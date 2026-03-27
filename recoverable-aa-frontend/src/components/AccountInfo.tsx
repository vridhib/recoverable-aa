import { useBalance, useReadContract } from "wagmi";
import { recoverableAccountAddress, recoverableAccountAbi } from "../config/contract";
import { formatEther } from "viem";
import { usePendingRecovery } from "../hooks/usePendingRecovery";


/**
 * Displays the account info for the RecoverableAccount address.
 * Non-owners and owners are shown the same information.
 * @returns UI for the RecoverableAccount basic info (owner, entry point, timelock (if applicable), and balance).
 */
export function AccountInfo() {
    // Read the RecoverableAccount current owner
    const { data: owner, isLoading: isOwnerLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'owner'
    }) as { 
        data: `0x${string}` | undefined
        isLoading: boolean
    }

    // Read the RecoverableAccount EntryPoint address
    const { data: entryPoint, isLoading: isEntryPointLoading } = useReadContract({
        address: recoverableAccountAddress,
        abi: recoverableAccountAbi,
        functionName: 'getEntryPoint'
    }) as { 
        data: `0x${string}` | undefined
        isLoading: boolean 
    }

    // Read the RecoverableAccount balance
    const { data: balance, isLoading: isBalanceLoading } = useBalance({ address: recoverableAccountAddress})

    // Read the pending recovery info
    const { timelockEnd, isActive, isLoading: isPendingRecoveryLoading } = usePendingRecovery()

    // Wait for all the data to load
    if (isOwnerLoading || isEntryPointLoading || isBalanceLoading || isPendingRecoveryLoading) {
        return <div>Loading account info...</div>
    }

    // Return the UI for the RecoverableAccount basic info (owner, entry point, timelock (if applicable), and balance)
    return (
        <div className="p-4 border rounded">
            <h2>Recoverable Account Info</h2>
            <p>Owner: {owner || "Not set"}</p>
            <p>Entry Point: {entryPoint || "Unknown"}</p>
            <p>Pending Recovery Timelock End: {isActive ? timelockEnd : "No pending recovery"}</p>
            <p>Balance: {balance ? formatEther(balance.value) : "0"} ETH</p>
        </div>
    )
}