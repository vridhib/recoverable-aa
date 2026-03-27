import { useWriteContract } from "wagmi";
import { useIsOwner } from "../hooks/useRole";
import { useState } from "react";
import { isAddress, parseEther } from "viem";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { getUserFriendlyErrorMessage } from "../utils/errorFormatter";


/**
 * Allows the owner to execute a transaction from the RecoverableAccount via the contract's `execute` function.
 * Supports plain ETH transfers or contract calls with arbitrary calldata.
 * Non‑owners see a message explaining that only the owner can perform this action.
 * @returns UI for the owner to send a transaction.
 */
export function SendTransaction() {
    // Get access control level
    const { isOwner, isLoading: isOwnerLoading } = useIsOwner()

    // Keep track of state
    const [dest, setDest] = useState("")      // Destination address
    const [value, setValue] = useState("")    // ETH value
    const [data, setData] = useState("")      // Calldata
    const [error, setError] = useState("")    // Errors

    const { writeContract, isPending } = useWriteContract()

    // Handle send transaction
    const handleSendTransaction = () => {
        // Check if destination is valid
        if (!isAddress(dest)) {
            setError("Invalid destination address")
            return
        }
        // Check if value is valid
        let weiValue = 0n
        try {
            weiValue = parseEther(value || "0")
        } catch {
            setError("Invalid ETH amount")
            return
        }
        // Check if calldata is valid
        const isValidHex = (str: string) => /^0x[0-9a-fA-F]*$/.test(str) && str.length % 2 === 0
        if (data && !isValidHex(data)) {
            setError("Calldata must be a valid hex string")
            return
        }
        // Write to contract
        writeContract({
            address: recoverableAccountAddress,
            abi: recoverableAccountAbi,
            functionName: 'execute',
            args: [dest, weiValue, (data || "0x") as `0x${string}`],
        }, {
            onSuccess: () => {
                setDest("")
                setValue("")
                setData("")
                setError("")
            },
            onError: (err) => setError(getUserFriendlyErrorMessage(err.message))
        })
    }

    // Wait for all data to load
    if (isOwnerLoading) {
        return <div className="p-4 border rounded">Loading...</div>
    }
    // Show message if user is not owner
    if (!isOwner) {
        return <div className="p-4 border rounded">Only the owner can send transactions.</div>
    }

    // Return a UI that allows the owner to send a transaction
    return (
        <div className="p-4 border rounded">
            <h2>Send Transaction</h2>
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <div className="space-y-2">
                <input
                    type="text"
                    placeholder="Destination address (0x...)"
                    value={dest}
                    onChange={(e) => {
                        setDest(e.target.value)
                        setError("")
                    }}
                    disabled={isPending}
                    className="w-full border p-1"
                />
                <input
                    type="text"
                    placeholder="Amount (ETH)"
                    value={value}
                    onChange={(e) => {
                        setValue(e.target.value)
                        setError("")
                    }}
                    disabled={isPending}
                    className="w-full border p-1"
                />
                <input
                    type="text"
                    placeholder="Calldata (hex, optional)"
                    value={data}
                    onChange={(e) => {
                        setData(e.target.value)
                        setError("")
                    }}
                    disabled={isPending}
                    className="w-full border p-1"
                />
                <button
                    onClick={handleSendTransaction}
                    disabled={isPending || !!error}
                    className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isPending ? "Sending..." : "Send Transaction"}
                </button>
            </div>
        </div>
    )
}