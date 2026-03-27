// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAccount} from "lib/account-abstraction/contracts/interfaces/IAccount.sol";
import {PackedUserOperation} from "lib/account-abstraction/contracts/interfaces/PackedUserOperation.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {SIG_VALIDATION_FAILED, SIG_VALIDATION_SUCCESS} from "lib/account-abstraction/contracts/core/Helpers.sol";
import {IEntryPoint} from "lib/account-abstraction/contracts/interfaces/IEntryPoint.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
/**
 * @title RecoverableAccount
 * @author Vridhi Brahmbhatt
 * @dev This is a recoverable account with social recovery via guardians 
 *      and a timelock. Anyone can initiate a recovery, but only 
 *      guardians can approve it. A threshold of guardian approvals is
 *      required before the proposed new owner can take over after 
 *      a timelock. The current owner or current guardians can cancel any 
 *      pending recovery at any time. This account is designed for a 
 *      small number of guardians (≤5) and implements EIP-4337, EIP-712,
 *      and EIP-1271.
 */
contract RecoverableAccount is IAccount, Ownable, EIP712, ReentrancyGuard {
    /*----------Errors----------*/
    error RecoverableAccount__NotFromEntryPoint();
    error RecoverableAccount__NotFromEntryPointOrOwner();
    error RecoverableAccount__CallFailed(bytes);
    error RecoverableAccount__OnlyGuardian();
    error RecoverableAccount__OnlyGuardianOrOwner();
    error RecoverableAccount__RecoveryAlreadyInitiated();
    error RecoverableAccount__RecoveryAlreadyExecuted();
    error RecoverableAccount__RecoveryAlreadyCancelled();
    error RecoverableAccount__GuardianAlreadyApproved();
    error RecoverableAccount__NoPendingRecovery();
    error RecoverableAccount__TimelockHasNotPassed();
    error RecoverableAccount__InsufficientApprovals();
    error RecoverableAccount__AlreadyGuardian();
    error RecoverableAccount__GuardianNotFound();
    error RecoverableAccount__InvalidRecoveryThreshold();
    error RecoverableAccount__InvalidProposedOwner();
    error RecoverableAccount__PayPrefundFailed();

    /*----------Events----------*/
    event GuardianAdded(address indexed guardian);
    event GuardianRemoved(address indexed guardian);
    event RecoveryThresholdSet(uint256 newThreshold);
    event RecoveryInitiated(address indexed proposedOwner, uint256 indexed nonce, uint256 timelockEnd);
    event RecoveryApproved(address indexed guardian, uint256 indexed nonce);
    event RecoveryExecuted(address indexed newOwner, uint256 indexed nonce);
    event RecoveryCancelled(uint256 indexed nonce);

    /*----------Type Declarations----------*/
    /// @notice This represents a pending recovery request.
    /// @dev The request becomes eligible for execution after timelockEnd and if approvals >= threshold.
    struct RecoveryRequest {
        address proposedOwner;      // Address that would become the new owner
        uint256 approvals;          // Number of guardian approvals received thus far
        uint256 timelockEnd;        // Timestamp that recovery can be executed at (block.timestamp + timelock) 
        bool executed;              // True if the recovery has already been executed
        bool cancelled;             // True if the recovery was cancelled by owner or guardian
    }

    /*----------State Variables----------*/
    /// @notice The required time (measured in seconds) that must elapse before a recovery request can be initiated.
    uint256 private constant TIMELOCK = 2 days;

    /// @notice The EIP-1271 magic value.
    bytes4 constant internal MAGICVALUE = 0x1626ba7e;
    bytes4 constant internal INVALID_SIGNATURE = 0xffffffff;

    /// @notice The address of the EntryPoint contract.
    IEntryPoint private immutable i_entryPoint;

    /// @notice An array that stores all current guardians.
    address[] private s_guardians;

    /// @notice A mapping that maps users to a boolean indicating guardianship.
    mapping(address => bool) private s_isGuardian;

    /// @notice The min number of guardian approvals required to execute recovery.
    uint256 private s_recoveryThreshold;

    /// @notice The current recovery nonce. This increments each time a new recovery is initiated.
    uint256 private s_currentRecoveryNonce;

    /// @notice This keeps track of previous and current recovery requests by mapping the recovery nonce to a RecoveryRequest.
    mapping(uint256 => RecoveryRequest) private s_recoveryRequests;

    /// @notice A mapping of recovery nonces to a mapping of guardians approvals.
    mapping(uint256 => mapping(address => bool)) private s_hasApproved;


    /*----------Modifiers----------*/
    modifier requireFromEntryPoint {
        if (msg.sender != address(i_entryPoint)) {
            revert RecoverableAccount__NotFromEntryPoint();
        }
        _;
    }

    modifier requireFromEntryPointOrOwner {
        if (msg.sender != address(i_entryPoint) && msg.sender != owner()) {
            revert RecoverableAccount__NotFromEntryPointOrOwner();
        }
        _;
    }

    modifier onlyGuardian() {
        if (!s_isGuardian[msg.sender]) {
            revert RecoverableAccount__OnlyGuardian();
        }
        _;
    }

    modifier onlyGuardianOrOwner() {
        if (!s_isGuardian[msg.sender] && msg.sender != owner()) {
            revert RecoverableAccount__OnlyGuardianOrOwner();
        }
        _;
    }

    modifier requireValidRecovery {
        RecoveryRequest storage pending = s_recoveryRequests[s_currentRecoveryNonce];
        if (pending.timelockEnd == 0) revert RecoverableAccount__NoPendingRecovery();
        if (pending.executed) revert RecoverableAccount__RecoveryAlreadyExecuted();
        if (pending.cancelled) revert RecoverableAccount__RecoveryAlreadyCancelled();
        _;
    }


    /*----------Functions----------*/
    constructor(address entryPoint) Ownable(msg.sender) EIP712("RecoverableAccount", "1") {
        i_entryPoint = IEntryPoint(entryPoint);
        s_recoveryThreshold = 1;
    }

    receive() external payable {}


    /*///////////////////////////////////////////////////////
                 Guardian Management Functions       
    ///////////////////////////////////////////////////////*/
    /**
     * @param guardian The address to be added as a guardian.
     * @notice This allows the owner to add a new guardian.
     */
    function addGuardian(address guardian) external onlyOwner {
        if (s_isGuardian[guardian]) revert RecoverableAccount__AlreadyGuardian();
        s_isGuardian[guardian] = true;
        s_guardians.push(guardian);
        emit GuardianAdded(guardian);
    }


    /**
     * @param guardian The address to be removed from the guardian list.
     * @notice This allows the owner to remove an existing guardian.
     * @dev This uses linear search because the guardian set is expected to remain small (≤5). 
     *      This contract is designed for a small group of trusted individuals (e.g., friends or family).
     */
    function removeGuardian(address guardian) external onlyOwner {
        if (!s_isGuardian[guardian]) revert RecoverableAccount__GuardianNotFound();
        s_isGuardian[guardian] = false;
        // Remove guardian from s_guardians by replacing with last and removing last
        for (uint i = 0; i < s_guardians.length; i++) {
            if (s_guardians[i] == guardian) {
                s_guardians[i] = s_guardians[s_guardians.length - 1];
                s_guardians.pop();
                break;
            }
        }
        emit GuardianRemoved(guardian);
    }

    /**
     * @param newRecoveryThreshold The minimum number of guardian approvals required to execute a recovery.
     * @notice This allows the owner to update the recovery threshold.
     */ 
    function setRecoveryThreshold(uint256 newRecoveryThreshold) external onlyOwner {
        if (newRecoveryThreshold == 0 || newRecoveryThreshold > s_guardians.length) revert RecoverableAccount__InvalidRecoveryThreshold();
        s_recoveryThreshold = newRecoveryThreshold;
        emit RecoveryThresholdSet(newRecoveryThreshold);
    }


    /*///////////////////////////////////////////////////////
                        Recovery Functions       
    ///////////////////////////////////////////////////////*/
    /**
     * @param proposedOwner The address that will become the new owner after a successful recovery.
     * @notice This function initiates the recovery process. Anyone can call this function.
     * @dev As an example, if the owner loses their private key, they can create a new wallet and propose it as the new owner.
     *      Guardians must then approve the request. Even if an attacker initiates a recovery, they cannot gain control
     *      because the approval step requires guardian signatures.
     */
    function initiateRecovery(address proposedOwner) external {
        RecoveryRequest memory pending = s_recoveryRequests[s_currentRecoveryNonce];

        // Allow a new recovery if:
        // - No previous recovery exists (timelockEnd == 0) OR
        // - The previous recovery was cancelled OR
        // - The previous recovery was executed
        bool isValid = pending.timelockEnd == 0 || pending.cancelled || pending.executed;
        if (!isValid) revert RecoverableAccount__RecoveryAlreadyInitiated();
        if (proposedOwner == address(0)) revert RecoverableAccount__InvalidProposedOwner();

        s_currentRecoveryNonce++;
        RecoveryRequest storage newRequest = s_recoveryRequests[s_currentRecoveryNonce];
        newRequest.proposedOwner = proposedOwner;
        newRequest.timelockEnd = block.timestamp + TIMELOCK;
        emit RecoveryInitiated(proposedOwner, s_currentRecoveryNonce, newRequest.timelockEnd);
    }


    /// @notice This approves the currently pending recovery. This can only be called by guardians, and each guardian may approve only once per recovery.
    function approveRecovery() external onlyGuardian requireValidRecovery {
        if (s_hasApproved[s_currentRecoveryNonce][msg.sender]) revert RecoverableAccount__GuardianAlreadyApproved();

        RecoveryRequest storage pending = s_recoveryRequests[s_currentRecoveryNonce];
        s_hasApproved[s_currentRecoveryNonce][msg.sender] = true;
        pending.approvals++;
        emit RecoveryApproved(msg.sender, s_currentRecoveryNonce);
    }


    /**
     * @param nonce The nonce of the pending recovery request being approved.
     * @param proposedOwner The proposed new owner (must match the recovery request's proposedOwner).
     * @param signature The EIP-712 signature from a guardian authorizing this approval.
     * @notice This allows anyone to submit a guardian's off-chain signature to approve a recovery request.
     *         The signature must be produced by a guardian and authorize the exact nonce and proposedOwner.
     */
    function approveRecoveryBySig(uint256 nonce, address proposedOwner, bytes calldata signature) external {
        // Recover the signer from the signature
        bytes32 digest = _getRecoveryApprovalDigest(nonce, proposedOwner);
        address signer = ECDSA.recover(digest, signature);

        // Check that the signer is a guardian and has not already approved
        if (!s_isGuardian[signer]) revert RecoverableAccount__OnlyGuardian();
        if (s_hasApproved[nonce][signer]) revert RecoverableAccount__GuardianAlreadyApproved();

        // Check that the recovery request exists and is in a valid state
        RecoveryRequest storage pending = s_recoveryRequests[nonce];
        if (pending.timelockEnd == 0) revert RecoverableAccount__NoPendingRecovery();
        if (pending.executed) revert RecoverableAccount__RecoveryAlreadyExecuted();
        if (pending.cancelled) revert RecoverableAccount__RecoveryAlreadyCancelled();
        if (pending.proposedOwner != proposedOwner) revert RecoverableAccount__InvalidProposedOwner();

        // Record the approval
        s_hasApproved[nonce][signer] = true;
        pending.approvals++;

        emit RecoveryApproved(signer, nonce);
    }


    /// @notice This executes the pending recovery after the timelock has passed and enough approvals have been collected. Anyone may call this.
    function executeRecovery() external requireValidRecovery {
        RecoveryRequest storage pending = s_recoveryRequests[s_currentRecoveryNonce];
        if (block.timestamp < pending.timelockEnd) revert RecoverableAccount__TimelockHasNotPassed();
        if (pending.approvals < s_recoveryThreshold) revert RecoverableAccount__InsufficientApprovals();

        pending.executed = true;
        address newOwner = pending.proposedOwner;
        _transferOwnership(newOwner);
        emit RecoveryExecuted(newOwner, s_currentRecoveryNonce);
    }


    /// @notice This cancels the pending recovery. Only the current owner or a guardian can cancel a recovery request. 
    function cancelRecovery() external onlyGuardianOrOwner requireValidRecovery {
        RecoveryRequest storage pending = s_recoveryRequests[s_currentRecoveryNonce];
        pending.cancelled = true;
        emit RecoveryCancelled(s_currentRecoveryNonce);
    }


    /*///////////////////////////////////////////////////////
                 Minimal Account User Functions       
    ///////////////////////////////////////////////////////*/
    /**
     * @param dest The destination address (EOA or smart contract).
     * @param value The amount of ETH to transfer.
     * @param functionData The calldata to execute at the destination (can be empty for plain ETH transfers).
     * @notice This function executes a transaction from this account. It uses ReentrancyGuard to prevent reentrancy attacks.
     */
    function execute(address dest, uint256 value, bytes calldata functionData) external requireFromEntryPointOrOwner nonReentrant {
        (bool success, bytes memory result) = dest.call{value: value}(functionData);
        if (!success) revert RecoverableAccount__CallFailed(result);
    }

    /**
     * @param userOp The user operation to validate
     * @param userOpHash The hash of the user operation
     * @param missingAccountFunds The amount that the entry point will deduct from this account's deposit to cover gas costs
     * @return validationData Packed validation data (0 for success, 1 for failure, or encoded with validAfter/validUntil)
     * @notice This validates a user operation according to ERC-4337 and pays the required prefund.
     */
    function validateUserOp(PackedUserOperation calldata userOp, bytes32 userOpHash, uint256 missingAccountFunds) 
        external
        requireFromEntryPoint
        returns (uint256 validationData) 
    {
        validationData = _validateSignature(userOp, userOpHash);
        _payPrefund(missingAccountFunds);
    }


    /**
     * @param msgHash The hash of the message to verify
     * @param signature The signature to check
     * @return magicValue The EIP-1271 magic value (0x1626ba7e) if valid, otherwise 0xffffffff
     * @notice Implements EIP-1271 to allow verification that a signature is valid for the owner of this account.
     */
    function isValidSignature(bytes32 msgHash, bytes calldata signature) external view returns (bytes4 magicValue) {
        (address signer, ECDSA.RecoverError error,) = ECDSA.tryRecover(msgHash, signature);
        if (error == ECDSA.RecoverError.NoError && signer == owner()) {
            return MAGICVALUE;
        }
        return INVALID_SIGNATURE;
    }


    /*///////////////////////////////////////////////////////
                        Internal Functions       
    ///////////////////////////////////////////////////////*/
    // This validates the signature of a user operation.
    function _validateSignature(PackedUserOperation calldata userOp, bytes32 userOpHash) 
        internal 
        view 
        returns (uint256 validationData) 
    {
        bytes32 ethSignedMessageHash = MessageHashUtils.toEthSignedMessageHash(userOpHash);
        (address signer, ECDSA.RecoverError error,) = ECDSA.tryRecover(ethSignedMessageHash, userOp.signature);

        if (error != ECDSA.RecoverError.NoError || signer != owner()) {
            return SIG_VALIDATION_FAILED;
        }
        return SIG_VALIDATION_SUCCESS;
    }


    // This gets the EIP‑712 digest for a recovery approval.
    function _getRecoveryApprovalDigest(uint256 nonce, address proposedOwner) internal view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(
            keccak256("RecoveryApproval(uint256 nonce,address proposedOwner)"),
            nonce,
            proposedOwner
        ));
        return _hashTypedDataV4(structHash);
    }


    // This is a standard ERC‑4337 helper that pays the entry point for gas.
    function _payPrefund(uint256 missingAccountFunds) internal {
        if (missingAccountFunds != 0) {
            (bool success,) = payable(msg.sender).call{value: missingAccountFunds, gas: type(uint256).max}("");
            if (!success) revert RecoverableAccount__PayPrefundFailed();
        }
    }


    /*///////////////////////////////////////////////////////
                            Getters       
    ///////////////////////////////////////////////////////*/
    /// @return The address of the EntryPoint contract.
    function getEntryPoint() external view returns (address) {
        return address(i_entryPoint);
    }

    /// @return The list of the current guardian addresses.
    function getGuardians() external view returns (address[] memory) {
        return s_guardians;
    }

    /// @return A boolean value indicating if a user is a guardian.
    function isGuardian(address user) external view returns (bool) {
        return s_isGuardian[user];
    }

    /// @return A boolean value indicating if a guardian has approved a recovery request for the given recovery nonce.
    function hasApproved(address guardian, uint256 recoveryNonce) external view returns (bool) {
        return s_hasApproved[recoveryNonce][guardian];
    }

    /// @return The current pending recovery request details.
    function getPendingRecovery() external view returns (RecoveryRequest memory) {
        return s_recoveryRequests[s_currentRecoveryNonce];
    }

    /// @param recoveryNonce The nonce of the recovery request.
    /// @return The recovery request details for the given nonce.
    function getRecoveryRequest(uint256 recoveryNonce) external view returns (RecoveryRequest memory) {
        return s_recoveryRequests[recoveryNonce];
    }

    /// @return The timelock duration (in seconds).
    function getTimelock() external pure returns (uint256) {
        return TIMELOCK;
    }

    /// @return The current recovery threshold (minimum guardian approvals needed).
    function getRecoveryThreshold() external view returns (uint256) {
        return s_recoveryThreshold;
    }

    /// @return The current recovery nonce (increments with each new recovery).
    function getCurrentRecoveryNonce() external view returns (uint256) {
        return s_currentRecoveryNonce;
    }

    /// @return The EIP-712 domain separator used for off-chain signatures.
    function domainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    /// @return This gets the EIP‑712 digest for a recovery approval.
    function getRecoveryApprovalDigest(uint256 nonce, address proposedOwner) external view returns (bytes32) {
        return _getRecoveryApprovalDigest(nonce, proposedOwner);
    }
}