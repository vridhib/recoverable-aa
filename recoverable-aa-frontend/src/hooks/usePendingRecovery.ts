import { useReadContract } from "wagmi";
import { recoverableAccountAbi, recoverableAccountAddress } from "../config/contract";
import { useCallback } from "react";


interface RecoveryRequest {
  proposedOwner: `0x${string}`
  approvals: bigint
  timelockEnd: bigint
  executed: boolean
  cancelled: boolean
}

/**
 * Custom hook to fetch and derive the current pending recovery state.
 * @returns Object containing the pending recovery data and computed state flags.
 */
export function usePendingRecovery(): {
  pendingRecovery: RecoveryRequest | null
  currentNonce: bigint | undefined
  refetch: () => void
  isLoading: boolean
  exists: boolean
  isActive: boolean
  isExecuted: boolean
  isCancelled: boolean
  isThresholdMet: boolean
  timelockEnd: string | undefined
  isTimelockPassed: boolean
} {
  // Fetch the pending recovery struct
  const { data: pendingRecovery, refetch: refetchRecovery, isLoading: isRecoveryLoading } = useReadContract({
    address: recoverableAccountAddress,
    abi: recoverableAccountAbi,
    functionName: 'getPendingRecovery'
  }) as {
    data: RecoveryRequest | undefined
    refetch: () => void
    isLoading: boolean
  }

  // Fetch the current recovery threshold (minimum number of guardian approvals)
  const { data: recoveryThreshold, refetch: refetchThreshold, isLoading: isThresholdLoading } = useReadContract({
    address: recoverableAccountAddress,
    abi: recoverableAccountAbi,
    functionName: 'getRecoveryThreshold'
  }) as { 
    data: bigint | undefined
    refetch: () => void
    isLoading: boolean 
  }

  // Fetch the current recovery nonce (incremented each time a new recovery request is initiated)
  const { data: currentNonce, refetch: refetchNonce, isLoading: isNonceLoading } = useReadContract({
    address: recoverableAccountAddress,
    abi: recoverableAccountAbi,
    functionName: 'getCurrentRecoveryNonce'
  }) as { 
    data: bigint | undefined
    refetch: () => void
    isLoading: boolean 
  }

  // Combined loading state that is true if any of the 3 reads are still fetching
  const isLoading = isRecoveryLoading || isThresholdLoading || isNonceLoading

  // Combined refetch that refreshes all 3 contract calls
  const refetch = useCallback(() => {
    refetchRecovery()
    refetchThreshold()
    refetchNonce()
  }, [refetchRecovery, refetchThreshold, refetchNonce])

  // If the data is still loading, return a loading state
  if (isLoading) {
    return {
      pendingRecovery: null,
      currentNonce: undefined,
      refetch,
      isLoading: true,
      exists: false,
      isActive: false,
      isExecuted: false,
      isCancelled: false,
      isThresholdMet: false,
      timelockEnd: undefined,
      isTimelockPassed: false
    }
  }

  // If there is no active recovery, return an "empty" state
  if (!pendingRecovery || pendingRecovery.timelockEnd === 0n) {
    return {
      pendingRecovery: null,
      currentNonce: undefined,
      refetch,
      isLoading: false,
      exists: false,
      isActive: false,
      isExecuted: false,
      isCancelled: false,
      isThresholdMet: false,
      timelockEnd: undefined,
      isTimelockPassed: false,
    }
  }

  // Derive state flags from the fetched data
  const isExecuted = pendingRecovery.executed
  const isCancelled = pendingRecovery.cancelled
  const isActive = !isExecuted && !isCancelled
  const isThresholdMet = recoveryThreshold !== undefined && pendingRecovery.approvals >= recoveryThreshold

  // Convert the timelock timestamp to a human-readable string
  const timelockEnd = new Date(Number(pendingRecovery.timelockEnd) * 1000).toLocaleString()
  const isTimelockPassed = Math.floor(Date.now() / 1000) >= Number(pendingRecovery.timelockEnd)

  // Return the fully loaded recovery state
  return {
    pendingRecovery,
    currentNonce,
    refetch,
    isLoading: false,
    exists: true,
    isActive,
    isExecuted,
    isCancelled,
    isThresholdMet,
    timelockEnd,
    isTimelockPassed,
  }
}