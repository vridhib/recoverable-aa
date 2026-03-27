import { useWriteContract } from "wagmi";
import { useIsGuardian, useIsOwner } from "../hooks/useRole";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { usePendingRecovery } from "../hooks/usePendingRecovery";
import { useState } from "react";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Allows the owner and guardians to cancel a recovery request.
 * Non‑guardians and non-owner users see the buttons disabled with an explanatory tooltip.
 * If there is no active recovery, all users will see a message explaining that there is no 
   active recovery.
 * @returns UI for the owner and guardian to cancel a recovery request.
 */
export function CancelRecovery() {
    // Keep track of errors
    const [error, setError] = useState("")

    // Use the useRole hooks for access control
    const { isOwner, isLoading: isOwnerLoading } = useIsOwner()
    const { isGuardian, isLoading: isGuardianLoading } = useIsGuardian()

    // Read the pending recovery info
    const { refetch, isLoading: isRecoveryLoading, exists, isActive} = usePendingRecovery()

    const { writeContract, isPending } = useWriteContract()

    // Handle the cancel recovery request functionality
    const handleCancel = () => {
        setError("")
        writeContract({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'cancelRecovery'
        }, {
            onSuccess: () => refetch(),
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Wait for all the data to load
    if (isRecoveryLoading || isOwnerLoading || isGuardianLoading) return <div>Loading...</div>

    // If no active recovery exists, show a message and no button
    if (!exists || !isActive) {
        return <div className="p-4 border rounded">No active recovery.</div>
    }

    // Determine why the button is disabled (if any)
    const hasPermission = isOwner || isGuardian
    let disableReason = ""
    if (!hasPermission) {
        disableReason = "Only the owner or guardians can cancel a pending recovery request."
    }

    const canCancel = hasPermission && isActive

    // Return UI for owners or guardians to cancel a recovery request
    return (
        <div className="p-4 border rounded">
            <h2>Cancel Recovery</h2>
            {disableReason && (<p className="text-sm text-gray-500 mb-2">{disableReason}</p>)}
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <button 
                onClick={handleCancel}
                title={!canCancel ? disableReason : undefined}
                disabled={!canCancel || isPending}
                className="mt-2 px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isPending ? "Cancelling..." : "Cancel Recovery"}
            </button>
        </div>
    )
}