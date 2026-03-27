import { useState } from "react";
import { useSignTypedData, useReadContract, useWriteContract, useChainId, useAccount } from "wagmi";
import { useIsGuardian } from "../hooks/useRole";
import { usePendingRecovery } from "../hooks/usePendingRecovery";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Allows guardians to approve a pending recovery.
 * Provides two methods:
 * 1. An on-chain approval in which the guardian pays gas directly.
 * 2. An off-chain approval via EIP‑712 signature in which the guardian signs a message (gas‑free) 
 *    and then submits it.
 * If there is no active recovery, all users will see a message explaining that there is no 
   active recovery.
 * Non‑guardians see the buttons disabled with an explanatory tooltip.
 * @returns UI that allows guardians to approve a recovery.
 */
export function ApproveRecovery() {
    // Keep track of state (signing and errors)
    const [error, setError] = useState("")
    const [isSigning, setIsSigning] = useState(false)

    // Hooks for chain ID and typed data signing
    const chainId = useChainId()
    const { signTypedDataAsync } = useSignTypedData()

    // Get account and access control info
    const { address } = useAccount()
    const { isGuardian, isLoading: isGuardianLoading } = useIsGuardian()

    // Read the pending recovery info
    const { pendingRecovery, currentNonce, refetch, exists, isActive, isLoading: isRecoveryLoading } = usePendingRecovery()

    // Read if the current guardian has approved (only if the user is a guardian and a recovery request exists)
    const { data: hasApproved, isLoading: isHasApprovedLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'hasApproved',
        args: currentNonce ? [address, currentNonce] : undefined,
        query: { enabled: Boolean(isGuardian && currentNonce && address)}
    }) as {
        data: boolean
        isLoading: boolean
    }

    // Use write contract hooks
    const { writeContract: approveRecovery, isPending: isApproveRecoveryPending } = useWriteContract()
    const { writeContract: approveRecoveryBySig, isPending: isApproveRecoveryBySigPending } = useWriteContract()

    // Handle on-chain recovery approval functionality
    const handleApprove = () => {
        setError("")
        approveRecovery({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'approveRecovery'
        }, { 
            onSuccess: () => {
                refetch()
                setError("") 
            },
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Handle off-chain signature approval functionality
    const handleSignAndSubmit = async () => {
        setError("")
        if (!pendingRecovery || !currentNonce) return
        const domain = {
            name: 'RecoverableAccount',
            version: '1',
            chainId: chainId,
            verifyingContract: recoverableAccountAddress as `0x${string}`
        }
        const types = {
            RecoveryApproval: [
                { name: 'nonce', type: 'uint256'},
                { name: 'proposedOwner', type: 'address'}
            ]
        }
        const value = {
            nonce: currentNonce,
            proposedOwner: pendingRecovery.proposedOwner
        }
        setIsSigning(true)
        try {
            const signature = await signTypedDataAsync({ domain, types, primaryType: 'RecoveryApproval', message: value})
            approveRecoveryBySig({
                address: recoverableAccountAddress,
                abi: recoverableAccountAbi,
                functionName: 'approveRecoveryBySig',
                args: [value.nonce, value.proposedOwner, signature],
            }, { 
                onSuccess: () => {
                    refetch()
                    setError("")
                },
                onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
            })
        } catch {
            setError("Signature request failed.")
        } finally {
            setIsSigning(false)
        }
    }

    // Wait for all the data to load
    if (isGuardianLoading || isRecoveryLoading || isHasApprovedLoading) {
        return <div className="p-4 border rounded">Loading...</div>
    }

    // If there is no active recovery, show a message and no buttons
    if (!exists || !isActive) {
        return <div className="p-4 border rounded">No active recovery.</div>
    }

    // Derive the reason buttons are disabled (or empty if enabled)
    let disableReason = ""
    if (hasApproved) {
        disableReason = "You can only approve once."
    }
    if (!isGuardian) {
        disableReason = "Only guardians can approve."
    }

    // Return a UI that allows users and guardians to approve a recovery
    return (
        <div className="p-4 border rounded">
            <h2>Approve Recovery</h2>
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            {disableReason && (<p className="text-sm text-gray-500 mb-2">{disableReason}</p>)}
            <div className="mt-4 flex space-x-2">
                <button 
                    onClick={handleApprove} 
                    title={!isGuardian ? disableReason : undefined}
                    className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!isGuardian || isApproveRecoveryPending || hasApproved}
                    >
                        {isApproveRecoveryPending ? "Approving..." : "Approve Recovery (on-chain)"}
                </button>
                <button 
                    onClick={handleSignAndSubmit}
                    title={!isGuardian ? "Only guardians can sign the approval message." : undefined}
                    className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!isGuardian || isSigning || isApproveRecoveryBySigPending || hasApproved}
                >
                    {isSigning ? "Signing..." : isApproveRecoveryBySigPending ? "Approving..." : "Approve via Signature"}
                </button>
            </div>
        </div>
    )
}
