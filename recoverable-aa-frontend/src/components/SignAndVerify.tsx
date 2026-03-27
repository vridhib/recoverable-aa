import { useState } from "react";
import { useReadContract, useSignMessage } from "wagmi";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { hashMessage } from "viem";
import { useIsOwner } from "../hooks/useRole";


/**
 * Allows the owner to sign a message and verify that the signature is valid according to the EIP‑1271 standard.
 * The owner can type a message, sign it (via `personal_sign`), and then verify the signature on‑chain using the contract's `isValidSignature` function.
 * Non‑owners see a message explaining that only the owner can perform this action.
 * @returns UI for the owner to sign and verify a message.
 */
export function SignAndVerify() {
    // Magic value returned by isValidSignature when valid
    const MAGIC_VALUE = "0x1626ba7e"

    // Get access control level
    const { isOwner, isLoading: isOwnerLoading } = useIsOwner()

    // Keep track of state
    const [message, setMessage] = useState("")                            // Message
    const [signature, setSignature] = useState<`0x${string}` | null>(null)// Signature
    const [error, setError] = useState("")                                // Error
    const [verifyResult, setVerifyResult] = useState<string | null>(null)// Store signature verification result

    // Use sign message hook
    const { signMessageAsync, isPending: isSigning } = useSignMessage()

    // Read the result of isValidSignature
    const { refetch } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'isValidSignature',
        args: signature ? [hashMessage(message), signature] : undefined,
        query: { enabled: !!signature }
    }) as {
        refetch: () => Promise<{ data: unknown }>
    }

    // Handle signing functionality
    const handleSign = async () => {
        // Check if message is valid
        if (!message.trim()) {
            setError("Please enter a message to sign.")
            return
        }
        setError("")         
        setVerifyResult(null)
        try {
            const sig = await signMessageAsync({ message })
            setSignature(sig)
        } catch {
            setError("Signing cancelled or failed.")
        }
    }

    // Handle verify signature functionality
    const handleVerify = async () => {
        if (!signature) return
        setVerifyResult(null)
        try {
            const result = await refetch()
            const isValid = result.data as `0x${string}` | undefined
            if (isValid === MAGIC_VALUE) {
               setVerifyResult("Signature is valid (EIP-1271 verified)") 
            } else {
                setVerifyResult("Signature is invalid")
            }
        } catch {
            setVerifyResult("Verification failed")
        }
    }

    // Wait for all data to load
    if (isOwnerLoading) {
        return <div className="p-4 border rounded">Loading...</div>
    }
    // Show message if user is not owner
    if (!isOwner) {
        return <div className="p-4 border rounded">Only the owner can sign and verify.</div>
    }

    // Return UI to allow owner to verify signature
    return (
        <div className="p-4 border rounded">
            <h2>Sign & Verify (EIP-1271)</h2>
            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
            <div className="space-y-2">
                <textarea
                    placeholder="Enter a message to sign..."
                    value={message}
                    onChange={(e) => {
                        setMessage(e.target.value)
                        setVerifyResult(null)
                        setError("")
                        setSignature(null)
                    }}
                    className="w-full border p-1"
                    rows={3}
                />
                <button
                    onClick={handleSign}
                    disabled={isSigning || !!error}
                    className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    { isSigning ? "Signing..." : "Sign Message"}
                </button>
                <button
                    onClick={handleVerify}
                    disabled={!message || !signature}
                    className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Verify Signature (on-chain)
                </button>
                {signature && <p className="text-xs break-all mt-1">Signature: {signature}</p>}
                {verifyResult && <p className="text-sm mt-2">{verifyResult}</p>}
            </div>
        </div>
    )
}