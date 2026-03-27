// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {RecoverableAccount} from "../src/RecoverableAccount.sol";
import {DeployRecoverable} from "../script/DeployRecoverable.s.sol";
import {HelperConfig} from "../script/HelperConfig.s.sol";
import {SendPackedUserOp, PackedUserOperation, IEntryPoint} from "../script/SendPackedUserOp.s.sol";
import {Test} from "forge-std/Test.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {ERC20Mock} from "@openzeppelin/contracts/mocks/token/ERC20Mock.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";


contract RecoverableAccountTest is Test {
    using MessageHashUtils for bytes32;

    HelperConfig helperConfig;
    RecoverableAccount recoverableAccount;
    ERC20Mock usdc;
    SendPackedUserOp sendPackedUserOp;

    address guardian1;
    uint256 guardian1Key;
    address guardian2;
    uint256 guardian2Key;
    address ownersBackup;
    uint256 ownersBackupKey;
    
    address randomUser = makeAddr("randomUser");

    address owner = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266; 
    uint256 ownerKey = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80; 
    
    uint256 constant AMOUNT = 1e18;
    bytes4 constant MAGICVALUE = 0x1626ba7e;
    bytes4 constant INVALID_SIGNATURE = 0xffffffff;


    function setUp() public {
        DeployRecoverable deployer = new DeployRecoverable();
        (helperConfig, recoverableAccount) = deployer.deployRecoverableAccount();
        usdc = new ERC20Mock();
        sendPackedUserOp = new SendPackedUserOp();

        (guardian1, guardian1Key) = makeAddrAndKey("guardian1");
        (guardian2, guardian2Key) = makeAddrAndKey("guardian2");
        (ownersBackup, ownersBackupKey) = makeAddrAndKey("ownersBackup");

        vm.startPrank(owner);
        recoverableAccount.addGuardian(guardian1);
        recoverableAccount.addGuardian(guardian2);
        vm.stopPrank();
    }

    modifier initiatedRecovery {
        vm.prank(ownersBackup);
        recoverableAccount.initiateRecovery(ownersBackup);
        _;
    }

    modifier initiatedAndApprovedRecovery {
        vm.prank(ownersBackup);
        recoverableAccount.initiateRecovery(ownersBackup);
        vm.prank(guardian1);
        recoverableAccount.approveRecovery();
        _;
    }


    /*///////////////////////////////////////////////////////
                        addGuardian() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that addGuardian() reverts if non-owner tries to call it
    function testOnlyOwnerCanCallAddGuardian() public {
        vm.prank(guardian1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, guardian1));
        recoverableAccount.addGuardian(guardian2);
    }

    // Test that addGuardian() reverts if the owner tries to add an existing guardian
    function testAddGuardianRevertsIfOwnerAddsExistingGuardian() public {
        vm.startPrank(owner);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__AlreadyGuardian.selector);
        recoverableAccount.addGuardian(guardian1);
        vm.stopPrank();
    }

    // Test that addGuardian() allows the owner to add guardians and updates the state correctly
    function testOwnerCanAddGuardians() public {
        uint256 startingGuardianCount = recoverableAccount.getGuardians().length; // == 2

        vm.prank(owner);
        recoverableAccount.addGuardian(randomUser);

        uint256 endingGuardianCount = recoverableAccount.getGuardians().length; // == 3
        address[] memory guardians = recoverableAccount.getGuardians();

        assertEq(guardian1, guardians[0]);
        assertEq(guardian2, guardians[1]);
        assertEq(randomUser, guardians[2]);
        assertEq(recoverableAccount.isGuardian(guardian1), true);
        assertEq(recoverableAccount.isGuardian(guardian2), true);
        assertEq(recoverableAccount.isGuardian(randomUser), true);
        assertEq(endingGuardianCount, 3);
        assertGt(endingGuardianCount, startingGuardianCount);
    }


    /*///////////////////////////////////////////////////////
                        removeGuardian() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that removeGuardian() reverts if non-owner tries to call it
    function testOnlyOwnerCanCallRemoveGuardian() public {
        vm.prank(guardian1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, guardian1));
        recoverableAccount.removeGuardian(guardian2);
    }

    // Test that removeGuardian() reverts if the owner tries to remove a nonexistent guardian
    function testRemoveGuardianRevertsIfOwnerRemovesNonExistentGuardian() public {
        vm.prank(owner);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__GuardianNotFound.selector);
        recoverableAccount.removeGuardian(randomUser);
    }

    // Test that removeGuardian() allows the owner to remove guardians and updates the state correctly
    function testOwnerCanRemoveGuardians() public {
        uint256 startingGuardianCount = recoverableAccount.getGuardians().length; // == 2
        vm.prank(owner);
        recoverableAccount.removeGuardian(guardian1);

        uint256 endingGuardianCount = recoverableAccount.getGuardians().length; // == 1
        address[] memory guardians = recoverableAccount.getGuardians();

        assertEq(guardian2, guardians[0]);
        assertEq(recoverableAccount.isGuardian(guardian1), false);
        assertEq(recoverableAccount.isGuardian(guardian2), true);
        assertEq(endingGuardianCount, 1);
        assertLt(endingGuardianCount, startingGuardianCount);
    }


    /*///////////////////////////////////////////////////////
                   setRecoveryThreshold() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that setRecoveryThreshold() reverts if non-owner tries to call it
    function testOnlyOwnerCanCallSetRecoveryThreshold() public {
        vm.prank(guardian1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, guardian1));
        recoverableAccount.setRecoveryThreshold(5);
    }

    // Test that setRecoveryThreshold() reverts if the owner tries to set the recovery threshold to 0
    function testSetRecoveryThresholdRevertsWhenZero() public {
        vm.prank(owner);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__InvalidRecoveryThreshold.selector);
        recoverableAccount.setRecoveryThreshold(0);
    }

    // Test that setRecoveryThreshold() reverts if the owner tries to set the recovery threshold to a value above the guardian count
    function testSetRecoveryThresholdRevertsWhenAboveGuardianCount(uint256 newRecoveryThreshold) public {
        uint256 guardianCount = recoverableAccount.getGuardians().length; 
        newRecoveryThreshold = bound(newRecoveryThreshold, guardianCount + 1, type(uint256).max);

        vm.prank(owner);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__InvalidRecoveryThreshold.selector);
        recoverableAccount.setRecoveryThreshold(newRecoveryThreshold);
    }

    // Test that setRecoveryThreshold() allows the owner to set a new recovery threshold with valid input
    function testOwnerCanSetRecoveryThreshold(uint256 guardianCount, uint256 newRecoveryThreshold) public {
        guardianCount = bound(guardianCount, 1, 10); // reasonable max
        vm.startPrank(owner);
        for (uint256 i = 0; i < guardianCount; i++) {
            recoverableAccount.addGuardian(address(uint160(i + 1)));
        }
        newRecoveryThreshold = bound(newRecoveryThreshold, 1, guardianCount);
        recoverableAccount.setRecoveryThreshold(newRecoveryThreshold);
        assertEq(recoverableAccount.getRecoveryThreshold(), newRecoveryThreshold);
        vm.stopPrank();
    }

    /*///////////////////////////////////////////////////////
                    initiateRecovery() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that initiateRecovery() reverts if a recovery request was already initiated
    function testInitiateRecoveryRevertsIfRecoveryRequestPending() public {
        vm.startPrank(ownersBackup);
        recoverableAccount.initiateRecovery(ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyInitiated.selector);
        recoverableAccount.initiateRecovery(ownersBackup);
        vm.stopPrank();
    }

    // Test that initiateRecovery() reverts if a recovery request provides address(0) as the proposed owner
    function testInitiateRecoveryRevertsOnInvalidProposedOwner() public {
        vm.startPrank(ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__InvalidProposedOwner.selector);
        recoverableAccount.initiateRecovery(address(0));
        vm.stopPrank();
    }

    // Test that initiateRecovery() allows a user to make a recovery request (and properly updates the state)
    function testUserCanInitiateRecovery() public {
        vm.prank(ownersBackup);
        recoverableAccount.initiateRecovery(ownersBackup);

        // Check that the current recovery nonce was updated
        assertEq(1, recoverableAccount.getCurrentRecoveryNonce());  

        // Check that the recovery request was properly updated
        RecoverableAccount.RecoveryRequest memory expectedRecoveryRequest = RecoverableAccount.RecoveryRequest({
            proposedOwner: ownersBackup,
            approvals: 0,
            timelockEnd: block.timestamp + recoverableAccount.getTimelock(),
            executed: false,
            cancelled: false
        });
        assertEq(expectedRecoveryRequest.proposedOwner, recoverableAccount.getPendingRecovery().proposedOwner);
        assertEq(expectedRecoveryRequest.approvals, recoverableAccount.getPendingRecovery().approvals);
        assertEq(expectedRecoveryRequest.timelockEnd, recoverableAccount.getPendingRecovery().timelockEnd);
        assertEq(expectedRecoveryRequest.executed, recoverableAccount.getPendingRecovery().executed);
        assertEq(expectedRecoveryRequest.cancelled, recoverableAccount.getPendingRecovery().cancelled);
    }


    /*///////////////////////////////////////////////////////
                    approveRecovery() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that approveRecovery() reverts if called by a non-guardian user
    function testOnlyGuardiansCanCallApproveRecovery() public {
        vm.prank(ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__OnlyGuardian.selector);
        recoverableAccount.approveRecovery();
    }

    // Test that approveRecovery() reverts if the current recovery request has not been initiated
    function testApproveRecoveryRevertsIfRecoveryRequestNotInitiated() public {
        vm.prank(guardian1);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NoPendingRecovery.selector);
        recoverableAccount.approveRecovery();
    }

    // Test that approveRecovery() reverts if the current recovery request has already been executed
    function testApproveRecoveryRevertsIfRecoveryRequestExecuted() public initiatedRecovery {
        vm.prank(guardian1);
        recoverableAccount.approveRecovery();
        vm.warp(block.timestamp + recoverableAccount.getTimelock());
        recoverableAccount.executeRecovery();
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyExecuted.selector);
        recoverableAccount.executeRecovery();
    }

    // Test that approveRecovery() reverts if the current recovery request has been cancelled
    function testApproveRecoveryRevertsIfRecoveryRequestCancelled() public initiatedRecovery {
        vm.prank(owner);
        recoverableAccount.cancelRecovery();
        vm.prank(guardian1);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyCancelled.selector);
        recoverableAccount.approveRecovery();
    }

    // Test that approveRecovery() allows a guardian to approve a recovery request (and properly updates the state)
    function testGuardianCanApproveRecovery() public initiatedRecovery {
        vm.prank(guardian1);
        recoverableAccount.approveRecovery();
        // Check that the s_hasApproved mapping was updated
        uint256 recoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        assertEq(true, recoverableAccount.hasApproved(guardian1, recoveryNonce));  
        // Check that the recovery request approvals was properly updated
        assertEq(1, recoverableAccount.getPendingRecovery().approvals);
    }

    // Test that approveRecovery() reverts if a guardian tries to approve a recovery request twice
    function testGuardianCanOnlyApproveRecoveryOnce() public initiatedRecovery {
        vm.startPrank(guardian1);
        recoverableAccount.approveRecovery();
        vm.expectRevert(RecoverableAccount.RecoverableAccount__GuardianAlreadyApproved.selector);
        recoverableAccount.approveRecovery();
        vm.stopPrank();
    }

    /*///////////////////////////////////////////////////////
                    approveRecoveryBySig() Tests  
    ///////////////////////////////////////////////////////*/
    function _signRecoveryApproval(uint256 privateKey, uint256 nonce, address _proposedOwner) private view returns (bytes memory) {
        bytes32 digest = recoverableAccount.getRecoveryApprovalDigest(nonce, _proposedOwner);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, digest);
        return abi.encodePacked(r, s, v);
    }

    // Test that approveRecoveryBySig() reverts if the signer is not a guardian
    function testApproveRecoveryBySigRevertsIfSignerNotGuardian() public initiatedRecovery {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(ownersBackupKey, currentRecoveryNonce, ownersBackup);
        vm.prank(randomUser);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__OnlyGuardian.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() reverts if the guardian has already approved
    function testApproveRecoveryBySigRevertsIfGuardianApprovedPrior() public initiatedRecovery {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce, ownersBackup);
        vm.prank(randomUser);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__GuardianAlreadyApproved.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() reverts if there is no pending recovery request
    function testApproveRecoveryBySigRevertsIfNoPendingRecovery() public {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce, ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NoPendingRecovery.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() reverts if the recovery request already executed
    function testApproveRecoveryBySigRevertsIfAlreadyExecuted() public initiatedAndApprovedRecovery {
        vm.warp(block.timestamp + recoverableAccount.getTimelock());
        recoverableAccount.executeRecovery();
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian2Key, currentRecoveryNonce, ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyExecuted.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() reverts if the recovery request was cancelled
    function testApproveRecoveryBySigRevertsIfCancelled() public initiatedRecovery {
        vm.prank(owner);
        recoverableAccount.cancelRecovery();
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce, ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyCancelled.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() reverts if the proposed owner in the signature does not match the proposed owner in the recovery request
    function testApproveRecoveryBySigRevertsOnProposedOwnerMismatch() public initiatedRecovery {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce, randomUser);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__InvalidProposedOwner.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, randomUser, signature);
    }

    // Test that approveRecoveryBySig() reverts if given a malformed signature
    function testApproveRecoveryBySigRevertsOnInvalidSignature() public initiatedRecovery {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory invalidSignature = abi.encodePacked(bytes32(0), bytes32(0), uint8(0));
        vm.expectRevert();
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, invalidSignature);
    }

    // Test that approveRecoveryBySig() reverts if it is signed by a guardian but with the wrong nonce
    function testApproveRecoveryBySigRevertsWhenWrongNonce() public initiatedRecovery {
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce + 1, ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NoPendingRecovery.selector);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce + 1, ownersBackup, signature);
    }

    // Test that approveRecoveryBySig() allows anyone to submit a guardian's off-chain signature to approve a recovery request on their behalf
    function testUserCanCallApproveRecoveryBySig() public initiatedRecovery {
        // Address ownersBackup initiates the recovery request: initiatedRecovery
        // Address guardian1 signs approval
        uint256 currentRecoveryNonce = recoverableAccount.getCurrentRecoveryNonce();
        bytes memory signature = _signRecoveryApproval(guardian1Key, currentRecoveryNonce, ownersBackup);
        // Address randomUser calls approveRecoveryBySig()
        vm.prank(randomUser);
        recoverableAccount.approveRecoveryBySig(currentRecoveryNonce, ownersBackup, signature);
        // Verify that the approval was recorded
        assertEq(recoverableAccount.getPendingRecovery().approvals, 1);
    }


    /*///////////////////////////////////////////////////////
                    executeRecovery() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that executeRecovery() reverts if the current recovery request has not been initiated
    function testExecuteRecoveryRevertsIfRecoveryRequestNotInitiated() public {
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NoPendingRecovery.selector);
        recoverableAccount.executeRecovery();
    }

    // Test that executeRecovery() reverts if the current recovery request has already been executed
    function testExecuteRecoveryRevertsIfRecoveryRequestExecuted() public initiatedAndApprovedRecovery {
        vm.warp(block.timestamp + recoverableAccount.getTimelock());
        recoverableAccount.executeRecovery();
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyExecuted.selector);
        recoverableAccount.executeRecovery();
    }

    // Test that executeRecovery() reverts if the current recovery request has been cancelled
    function testExecuteRecoveryRevertsIfRecoveryRequestCancelled() public initiatedAndApprovedRecovery {
        vm.startPrank(guardian1);
        recoverableAccount.cancelRecovery();
        vm.expectRevert(RecoverableAccount.RecoverableAccount__RecoveryAlreadyCancelled.selector);
        recoverableAccount.executeRecovery();
        vm.stopPrank();
    }

    // Test that executeRecovery() reverts if the timelock has not passed
    function testExecuteRecoveryRevertsIfTimelockNotPassed() public initiatedAndApprovedRecovery {
        vm.expectRevert(RecoverableAccount.RecoverableAccount__TimelockHasNotPassed.selector);
        recoverableAccount.executeRecovery();
    }

    // Test that executeRecovery() reverts if there are not enough approvals
    function testExecuteRecoveryRevertsIfNotEnoughApprovals() public initiatedRecovery {
        vm.warp(block.timestamp + recoverableAccount.getTimelock());
        vm.expectRevert(RecoverableAccount.RecoverableAccount__InsufficientApprovals.selector);
        recoverableAccount.executeRecovery();
    }

    // Test that executeRecovery() can be called successfully an updates state
    function testCanCallExecuteRecovery() public initiatedAndApprovedRecovery {
        vm.warp(block.timestamp + recoverableAccount.getTimelock());
        recoverableAccount.executeRecovery();
        assertEq(true, recoverableAccount.getPendingRecovery().executed);
        assertEq(ownersBackup, recoverableAccount.owner());
    }


    /*///////////////////////////////////////////////////////
                    cancelRecovery() Tests  
    ///////////////////////////////////////////////////////*/
    // Test that cancelRecovery() allows the owner to cancel a recovery request
    function testOwnerCanCancelRecovery() public initiatedAndApprovedRecovery {
        vm.prank(owner);
        recoverableAccount.cancelRecovery();
        assertEq(true, recoverableAccount.getPendingRecovery().cancelled);
    }

    // Test that cancelRecovery() allows a guardian to cancel a recovery request
    function testGuardianCanCancelRecovery() public initiatedAndApprovedRecovery {
        vm.prank(guardian1);
        recoverableAccount.cancelRecovery();
        assertEq(true, recoverableAccount.getPendingRecovery().cancelled);
    }

    // Test that cancelRecovery() reverts if anyone other than the owner and not guardian tries to cancel a recovery request
    function testOnlyOwnerOrGuardianCanCancelRecovery() public initiatedAndApprovedRecovery {
        vm.prank(ownersBackup);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__OnlyGuardianOrOwner.selector);
        recoverableAccount.cancelRecovery();
    }


    /*///////////////////////////////////////////////////////
                        execute() Tests     
    ///////////////////////////////////////////////////////*/
    function testOwnerCanExecuteCommands() public {
        // Arrange
        assertEq(usdc.balanceOf(address(recoverableAccount)), 0);
        address dest = address(usdc);
        uint256 value = 0;
        bytes memory functionData = abi.encodeWithSelector(ERC20Mock.mint.selector, address(recoverableAccount), AMOUNT);

        // Act
        vm.prank(recoverableAccount.owner());
        recoverableAccount.execute(dest, value, functionData);

        // Assert
        assertEq(usdc.balanceOf(address(recoverableAccount)), AMOUNT);
    }

    function testExecuteRevertsWhenInsufficientBalance() public {
        bytes memory data = "";
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(RecoverableAccount.RecoverableAccount__CallFailed.selector, ""));
        recoverableAccount.execute(address(recoverableAccount), AMOUNT, data);
    }


    function testNonOwnerCannotExecuteCommands() public {
        // Arrange
        assertEq(usdc.balanceOf(address(recoverableAccount)), 0);
        address dest = address(usdc);
        uint256 value = 0;
        bytes memory functionData = abi.encodeWithSelector(ERC20Mock.mint.selector, address(recoverableAccount), AMOUNT);

        // Act
        vm.prank(guardian1);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NotFromEntryPointOrOwner.selector);
        recoverableAccount.execute(dest, value, functionData);
    }


    /*///////////////////////////////////////////////////////
                        Recover Signed Op Tests     
    ///////////////////////////////////////////////////////*/
    function testRecoverSignedOp() public {
        // Arrange
        assertEq(usdc.balanceOf(address(recoverableAccount)), 0);
        address dest = address(usdc);
        uint256 value = 0;
        bytes memory functionData = abi.encodeWithSelector(ERC20Mock.mint.selector, address(recoverableAccount), AMOUNT);
        bytes memory executeCallData = abi.encodeWithSelector(RecoverableAccount.execute.selector, dest, value, functionData);
        PackedUserOperation memory packedUserOp = sendPackedUserOp.generateSignedUserOperation(executeCallData, helperConfig.getConfig(), address(recoverableAccount));
        bytes32 userOperationHash = IEntryPoint(helperConfig.getConfig().entryPoint).getUserOpHash(packedUserOp);
        // Act
        address actualSigner = ECDSA.recover(userOperationHash.toEthSignedMessageHash(), packedUserOp.signature);

        // Assert
        assertEq(actualSigner, recoverableAccount.owner());
    }


    /*///////////////////////////////////////////////////////
                    validateUserOp() Tests     
    ///////////////////////////////////////////////////////*/
    // Helper function that returns a valid userOp and its hash, with the account funded
    function _createValidUserOpContext() private returns (PackedUserOperation memory, bytes32) {
        // Generate a valid userOp (signed by owner)
        address dest = address(usdc);
        uint256 value = 0;
        bytes memory functionData = abi.encodeWithSelector(ERC20Mock.mint.selector, address(recoverableAccount), AMOUNT);
        bytes memory executeCallData = abi.encodeWithSelector(RecoverableAccount.execute.selector, dest, value, functionData);
        PackedUserOperation memory packedUserOp = sendPackedUserOp.generateSignedUserOperation(
            executeCallData, helperConfig.getConfig(), address(recoverableAccount)
        );

        // Fund the account (needed for prefund)
        vm.deal(address(recoverableAccount), AMOUNT);

        // Compute the userOpHash
        bytes32 userOpHash = IEntryPoint(helperConfig.getConfig().entryPoint).getUserOpHash(packedUserOp);

        return (packedUserOp, userOpHash);
    }


    // Test that validateUserOps() succeeds
    function testValidationOfUserOps() public {
        (PackedUserOperation memory packedUserOp, bytes32 userOpHash) = _createValidUserOpContext();
        uint256 missingAccountFunds = 1e18;

        vm.prank(helperConfig.getConfig().entryPoint);
        uint256 validationData = recoverableAccount.validateUserOp(packedUserOp, userOpHash, missingAccountFunds);

        assertEq(validationData, 0, "should return SIG_VALIDATION_SUCCESS (0)");
    }


    // Test that validateUserOps() fails upon receiving a signature from a non-owner (wrong signer)
    function testValidateUserOpFailsWithWrongSigner() public {
        (PackedUserOperation memory packedUserOp, bytes32 userOpHash) = _createValidUserOpContext();

        // Create a signature from a random account
        uint256 fakePrivateKey = 0xB0B;
        bytes32 ethSignedHash = MessageHashUtils.toEthSignedMessageHash(userOpHash);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(fakePrivateKey, ethSignedHash);
        packedUserOp.signature = abi.encodePacked(r, s, v);
        uint256 missingAccountFunds = 1e18;

        vm.prank(helperConfig.getConfig().entryPoint);
        uint256 validationData = recoverableAccount.validateUserOp(packedUserOp, userOpHash, missingAccountFunds);

        assertEq(validationData, 1, "should return SIG_VALIDATION_FAILED (1)");
    }


    // Test that validateUserOps() fails upon receiving a malformed signature (invalid recovery)
    function testValidateUserOpFailsWithMalformedSignature() public {
        (PackedUserOperation memory packedUserOp, bytes32 userOpHash) = _createValidUserOpContext();
        // Corrupt 1 byte of the signature
        packedUserOp.signature[20] = packedUserOp.signature[20] ^ 0xff; // flip a byte
        uint256 missingAccountFunds = 1e18;

        vm.prank(helperConfig.getConfig().entryPoint);
        uint256 validationData = recoverableAccount.validateUserOp(packedUserOp, userOpHash, missingAccountFunds);

        assertEq(validationData, 1, "should return SIG_VALIDATION_FAILED (1)");
    }

    // Test that validateUserOps() reverts upon receiving a call from a non-EntryPoint address
    function testNonEntryPointCannotValidateUserOps() public {
        PackedUserOperation memory dummyUserOp;
        bytes32 dummyHash;
        uint256 dummyMissingAccountFunds = 0;

        vm.prank(owner);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__NotFromEntryPoint.selector);
        recoverableAccount.validateUserOp(dummyUserOp, dummyHash, dummyMissingAccountFunds);
    }

    // Test _payPrefund() success case via validateUserOps()
    function testPayPrefundSuccess() public {
        (PackedUserOperation memory packedUserOp, bytes32 userOpHash) = _createValidUserOpContext();
        uint256 missingAccountFunds = 1e18;
        
        uint256 initialEntryPointBalance = helperConfig.getConfig().entryPoint.balance;
        uint256 initialAccountBalance = address(recoverableAccount).balance;

        vm.prank(helperConfig.getConfig().entryPoint);
        recoverableAccount.validateUserOp(packedUserOp, userOpHash, missingAccountFunds);

        assertEq(helperConfig.getConfig().entryPoint.balance, initialEntryPointBalance + missingAccountFunds);
        assertEq(address(recoverableAccount).balance, initialAccountBalance - missingAccountFunds);
    }

    // Test _payPrefund() failure case via validateUserOps()
    function testPayPrefundRevertsWhenInsufficientBalance() public {
        (PackedUserOperation memory packedUserOp, bytes32 userOpHash) = _createValidUserOpContext();
        // Reset balance to zero (or a value < missingAccountFunds)
        vm.deal(address(recoverableAccount), 0);
        uint256 missingAccountFunds = 1e18;

        vm.prank(helperConfig.getConfig().entryPoint);
        vm.expectRevert(RecoverableAccount.RecoverableAccount__PayPrefundFailed.selector);
        recoverableAccount.validateUserOp(packedUserOp, userOpHash, missingAccountFunds);
    }


    /*///////////////////////////////////////////////////////
                        handleOps() Tests     
    ///////////////////////////////////////////////////////*/
    function testEntryPointCanExecuteCommands() public {
        // Arrange
        assertEq(usdc.balanceOf(address(recoverableAccount)), 0);
        address dest = address(usdc);
        uint256 value = 0;
        bytes memory functionData = abi.encodeWithSelector(ERC20Mock.mint.selector, address(recoverableAccount), AMOUNT);
        bytes memory executeCallData = abi.encodeWithSelector(RecoverableAccount.execute.selector, dest, value, functionData);
        PackedUserOperation memory packedUserOp = sendPackedUserOp.generateSignedUserOperation(
            executeCallData, helperConfig.getConfig(), address(recoverableAccount)
        );

        vm.deal(address(recoverableAccount), 1e18);

        PackedUserOperation[] memory ops = new PackedUserOperation[](1);
        ops[0] = packedUserOp;

        // Act
        vm.prank(guardian1);
        IEntryPoint(helperConfig.getConfig().entryPoint).handleOps(ops, payable(guardian1));

        // Assert
        assertEq(usdc.balanceOf(address(recoverableAccount)), AMOUNT);
    }


    /*///////////////////////////////////////////////////////
                    isValidSignature() Tests     
    ///////////////////////////////////////////////////////*/
    // Helper to generate a signature over a raw message hash (as expected by EIP-1271)
    function _signMessage(uint256 privateKey, bytes32 rawHash) private pure returns (bytes memory signature) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, rawHash);
        return abi.encodePacked(r, s, v);
    }

    // Test that isValidSignature() returns MAGICVALUE upon receiving a valid signature from the owner
    function testIsValidSignatureReturnsSuccessFromOwner() public {
        bytes32 rawHash = keccak256("hello");
        bytes memory signature = _signMessage(ownerKey, rawHash);
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, MAGICVALUE);
    }

    // Test that isValidSignature() returns INVALID_SIGNATURE upon receiving an invalid signature from a non-owner
    function testIsValidSignatureReturnsErrorFromNonOwner() public {
        bytes32 rawHash = keccak256("hello");
        bytes memory signature = _signMessage(guardian1Key, rawHash);
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, INVALID_SIGNATURE);
    }

    // Test that isValidSignature() returns INVALID_SIGNATURE upon receiving a tampered signature
    function testIsValidSignatureReturnsErrorOnTamperedSig() public {
        bytes32 rawHash = keccak256("hello");
        bytes memory signature = _signMessage(ownerKey, rawHash);
        signature[signature.length - 1] = signature[signature.length - 1] ^ 0xff;
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, INVALID_SIGNATURE);
    }

    // Test that isValidSignature() returns INVALID_SIGNATURE upon receiving a malformed (too short) signature
    function testIsValidSignatureMalformedSignature() public view {
        bytes32 rawHash = keccak256("hello");
        bytes memory signature = hex"1234"; // 2 bytes only
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, INVALID_SIGNATURE);
    } 

    // Test that isValidSignature() returns INVALID_SIGNATURE upon receiving a 0-length signature
    function testIsValidSignatureZeroSignature() public view {
        bytes32 rawHash = keccak256("hello");
        bytes memory signature = "";
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, INVALID_SIGNATURE);
    }

    // Test that isValidSignature() returns MAGICVALUE upon receiving any valid signature from the owner
    function testIsValidSignatureValid(bytes32 rawHash) public {
        bytes memory signature = _signMessage(ownerKey, rawHash);
        bytes4 result = recoverableAccount.isValidSignature(rawHash, signature);
        assertEq(result, MAGICVALUE);
    }
}