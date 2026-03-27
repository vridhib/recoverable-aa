import { useWriteContract } from "wagmi";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { usePendingRecovery } from "../hooks/usePendingRecovery";
import { useState } from "react";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Allows users to execute a recovery request.
 * Requires a 2-day timelock and the threshold recovery number of approvals.
 * If there is no active recovery, all users will see a message explaining that there is no 
   active recovery.
 * @returns UI for users to execute a recovery request.
 */
export function ExecuteRecovery() {
    // Keep track of errors
    const [error, setError] = useState("")

    // Read the pending recovery info
    const { refetch, exists, isActive, isThresholdMet, isTimelockPassed, isLoading: isRecoveryLoading } = usePendingRecovery()

    const { writeContract, isPending } = useWriteContract()

    // Handle execute recovery request functionality
    const handleExecute = () => {
        setError("")
        writeContract({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'executeRecovery'
        }, {
            onSuccess: () => refetch(),
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Wait for all the data to load
    if (isRecoveryLoading) return <div>Loading...</div>

    // If no active recovery exists, show a message and no button
    if (!exists || !isActive) {
        return <div className="p-4 border rounded">No active recovery.</div>
    }

    // Determine why the button is disabled (if any)
    let disableReason = ""
    if (!isThresholdMet) {
        disableReason = "Not enough guardian approvals yet."
    } else if (!isTimelockPassed) {
        disableReason = "Timelock has not passed yet."
    }

    const canExecute = isActive && isThresholdMet && isTimelockPassed

    // Return UI for users to execute a recovery request
    return (
        <div className="p-4 border rounded">
            <h2>Execute Recovery</h2>
            {disableReason && (<p className="text-sm text-gray-500 mb-2">{disableReason}</p>)}
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <button 
                onClick={handleExecute}
                title={!canExecute ? disableReason : undefined}
                disabled={!canExecute || isPending}
                className="mt-2 px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isPending ? "Executing..." : "Execute Recovery"}
            </button>
        </div>
    )
}