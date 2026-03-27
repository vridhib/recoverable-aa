import { usePendingRecovery } from "../hooks/usePendingRecovery";


/**
 * Displays the status of the current recovery request by showing execution and cancellation 
   status as well as the approval count, timelock end, proposed owner, and recovery nonce.
 * If there is no active recovery, all users will see a message explaining that there is no 
   active recovery.
 * @returns UI for users to view the status of the current recovery request.
 */
export function PendingRecovery() {
    // Read the pending recovery info
    const { pendingRecovery, currentNonce, isLoading: isRecoveryLoading, exists, isExecuted, isCancelled, isActive, isThresholdMet, timelockEnd, isTimelockPassed } = usePendingRecovery()

    // Wait for all the data to load
    if (isRecoveryLoading) {
        return <div className="p-4 border rounded">Loading...</div>
    }
    // If there is no recovery request at all, show a message
    if (!exists) {
        return <div className="p-4 border rounded">No pending recovery</div>
    }

    const canExecute = isActive && isThresholdMet && isTimelockPassed

    // Return UI for users to view the status of the current recovery request
    return (
        <div className="p-4 border rounded">
            <h2>Recovery Request Status (Nonce: {currentNonce?.toString()})</h2>
            <p>Proposed Owner: {pendingRecovery?.proposedOwner}</p>
            <p>Approvals: {pendingRecovery?.approvals.toString()}</p>
            <p>Timelock End: {timelockEnd}</p>
            <p>Executed: {isExecuted ? "Yes" : "No"}</p>
            <p>Cancelled: {isCancelled ? "Yes" : "No"}</p>
            {canExecute && <p className="text-green-600">Ready to execute</p>}
        </div>
    )
}