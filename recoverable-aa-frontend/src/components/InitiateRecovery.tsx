import { useWriteContract } from "wagmi";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { useState } from "react";
import { isAddress } from "viem";
import { usePendingRecovery } from "../hooks/usePendingRecovery";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Allows users to initiate a recovery request.
 * If there is an active recovery, all users will see a message explaining that there is an active recovery.
 * @returns UI for users to initiate a recovery request.
 */
export function InitiateRecovery() {
    // Keep track of state (proposed owner and errors)
    const [proposedOwner, setProposedOwner] = useState("")
    const [error, setError] = useState("")

    // Read the pending recovery info
    const { refetch, isLoading: isRecoveryLoading, isActive, exists } = usePendingRecovery()

    const { writeContract, isPending }  = useWriteContract();

    // Handle initiate recovery functionality
    const handleInitiate = () => {
        if (!isAddress(proposedOwner)) {
            setError("Please enter a valid address.")
            return
        }
        writeContract({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'initiateRecovery',
            args: [proposedOwner]
        }, { 
            onSuccess: () => {
                setProposedOwner("")
                setError("")
                refetch()
           },
           onError: (err) => {
                setError(getUserFriendlyErrorMessage(err.message))
           }
        })
    }

    // Wait for all the data to load
    if (isRecoveryLoading) return <div>Loading...</div>

    // If there is an active recovery, show a message 
    if (exists && isActive) return <div className="p-4 border rounded">A recovery request is already pending. You cannot initiate another one until it is executed or cancelled.</div>

    // Return UI for users to initiate a recovery request
    return (
        <div className="p-4 border rounded">
            <h2>Initiate Recovery</h2>
            <input
                value={proposedOwner}
                onChange={e => {
                    setProposedOwner(e.target.value)
                    setError("")
                }}
                placeholder="0x..."
                className="border p-1 mr-2"
            />
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <button 
                onClick={handleInitiate}
                disabled={isPending}
                className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isPending ? "Submitting..." : "Propose New Owner"}
            </button>
        </div>
    )
}