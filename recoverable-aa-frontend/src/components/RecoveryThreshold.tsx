import { useReadContract, useWriteContract } from "wagmi";
import { useIsOwner } from "../hooks/useRole";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { useState } from "react";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Displays the current recovery threshold and allows the owner to update the recovery threshold.
 * Non‑owners can view the current threshold but cannot change it.
 * @returns UI for the owner to update the recovery threshold & for non-owners to view the current setting.
 */
export function RecoveryThreshold() {
    // Keep track of state (new threshold and errors)
    const [newRecoveryThreshold, setNewRecoveryThreshold] = useState("")
    const [error, setError] = useState("")

    // Use owner hook for access control
    const { isOwner, isLoading: isOwnerLoading } = useIsOwner()

    // Read the RecoverableAccount guardians list
    const { data: guardians, isLoading: isGuardiansLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'getGuardians'
    }) as {
        data: `0x${string}`[] | undefined
        refetch: () => void
        isLoading: boolean
    }

    // Read the RecoverableAccount recovery threshold value
    const { data: recoveryThreshold, refetch: refetchThreshold, isLoading: isThresholdLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'getRecoveryThreshold'
    }) as { 
        data: bigint | undefined
        refetch: () => void
        isLoading: boolean  
    }

    const { writeContract, isPending } = useWriteContract()

    // Handle updating the recovery threshold
    const handleSetRecoveryThreshold = () => {
        const value = parseInt(newRecoveryThreshold)
        const guardianCount = (guardians || []).length
        if (isNaN(value) || value <= 0 || value > guardianCount) {
            setError(`Recovery threshold must be between 1 and ${guardianCount}.`)
            return
        }
        writeContract({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'setRecoveryThreshold',
            args: [BigInt(value)]
        }, {
            onSuccess: () => {
                setNewRecoveryThreshold("")
                setError("")
                refetchThreshold()
            },
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Wait for all the data to load
    if (isOwnerLoading || isGuardiansLoading || isThresholdLoading) return <div>Loading...</div>

    const guardianList = guardians || []
    const canModify = isOwner
    const currentThreshold = recoveryThreshold?.toString() ?? "?"

    // Return the UI for the owner to update the recovery threshold & for non-owners to view the current setting
    return (
        <div className="p-4 border rounded">
            <h2>Recovery Threshold</h2>
            {!canModify && (
                <p className="text-sm text-gray-500 mb-2">Only the owner can update the recovery threshold.</p>
            )}
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <p>Current: {currentThreshold}</p>
            <input
                type="number"
                value={newRecoveryThreshold}
                disabled={!canModify || isPending}
                onChange={(e) => {
                    setNewRecoveryThreshold(e.target.value)
                    setError("")
                }}
                className="border p-1 mr-2"
                min="1"
                max={guardianList.length}
                placeholder="New threshold"
            />
            <button 
                onClick={handleSetRecoveryThreshold}
                disabled={!canModify || isPending}
                title={!canModify ? "Only the owner can update the recovery threshold" : undefined}
                className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isPending ? "Updating..." : "Update Recovery Threshold"}
            </button>
        </div>
    )
}