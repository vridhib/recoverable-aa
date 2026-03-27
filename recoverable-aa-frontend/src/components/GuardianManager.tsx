import { useState } from "react";
import { useReadContract, useWriteContract } from "wagmi";
import { recoverableAccountAddress, recoverableAccountAbi } from "../config/contract";
import { isAddress } from "viem";
import { useIsOwner } from "../hooks/useRole";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Displays the current guardian list and allows the owner to update the current guardian list.
 * Non‑owners can view the current guardian list but cannot change it.
 * @returns UI for the owner to update the guardian list & for non-owners to view the current setting.
 */
export function GuardianManager() {
    // Keep track of state (guardians and errors)
    const [guardianToAdd, setGuardianToAdd] = useState("")
    const [error, setError] = useState("")
    const [guardianToRemove, setGuardianToRemove] = useState<string | null>(null)

    // Use owner hook for access control
    const { isOwner, isLoading: isOwnerLoading } = useIsOwner()

    // Read the RecoverableAccount guardians list
    const { data: guardians, refetch, isLoading: isGuardiansLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'getGuardians'
    }) as { 
        data: `0x${string}`[] | undefined
        refetch: () => void 
        isLoading: boolean
    }

    // Write contract hooks
    const { writeContract: addGuardian, isPending: isAddGuardianPending } = useWriteContract()
    const { writeContract: removeGuardian, isPending: isRemoveGuardianPending } = useWriteContract()

    // Handle adding a new guardian
    const handleAddGuardian = () => {
        if (!isAddress(guardianToAdd)) {
            setError("Invalid address")
            return
        } 
        const isAlreadyGuardian = guardians?.some((g) => g == guardianToAdd)
        if (isAlreadyGuardian) {
            setError("This address is already a guardian")
            return
        }
        addGuardian({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'addGuardian',
            args: [guardianToAdd]
        }, {
            onSuccess: () => {
                setGuardianToAdd("")
                setError("")
                refetch()
            },
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Handle removing a guardian
    const handleRemoveGuardian = (guardian: string) => {
        setGuardianToRemove(guardian)
        removeGuardian(
        {
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'removeGuardian',
            args: [guardian],
        }
        , { 
            onSuccess: () => {
                setGuardianToRemove(null)
                setError("")
                refetch()
            },
            onError: (err) => {
                setError(getUserFriendlyErrorMessage(err.message))
                setGuardianToRemove(null)
            } 
        })
    }

    // Wait for all the data to load
    if (isOwnerLoading || isGuardiansLoading) return <div>Loading...</div>

    const guardianList = guardians || []
    const canModify = isOwner

    // Return the UI for the owner to update the guardian list & for non-owners to view the current setting
    return (
        <div className="p-4 border rounded">
            <h2>Guardians</h2>
            {!canModify && (
                <p className="text-sm text-gray-500 mb-2">Only the owner can add or remove guardians.</p>
            )}
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}

            <ul>
                {guardianList.map((g) => (
                    <li key={g} className="flex justify-between items-center py-1">
                        <span>{g}</span>
                        <button 
                            onClick={() => handleRemoveGuardian(g)}
                            disabled={!canModify || isRemoveGuardianPending}
                            title={!canModify ? "Only the owner can remove guardians." : undefined}
                            className="text-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isRemoveGuardianPending && g === guardianToRemove ? "Removing..." : "Remove"}
                        </button>
                    </li>
                ))}
            </ul>

            <div className="flex gap-2 mt-2">
                <input
                    value={guardianToAdd}
                    onChange={e => {
                        setGuardianToAdd(e.target.value)
                        setError("")
                    }}
                    placeholder="0x..."
                    className="border p-1"
                    disabled={!canModify}
                />
                <button 
                    onClick={handleAddGuardian}
                    disabled={!canModify || isAddGuardianPending}
                    title={!canModify ? "Only the owner can add guardians." : undefined}
                    className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isAddGuardianPending ? "Adding..." : "Add Guardian"}
                </button>
            </div>
        </div>
    )
}