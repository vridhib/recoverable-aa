import { useAccount, useReadContract } from 'wagmi';
import { recoverableAccountAddress, recoverableAccountAbi } from '../config/contract';


/**
 * Custom hook to fetch and derive if the current address is the owner.
 * @returns isLoading and isOwner flags.
 */
export function useIsOwner() {
  const { address } = useAccount()
  const { data: owner, isLoading } = useReadContract({
    address: recoverableAccountAddress,
    abi: recoverableAccountAbi,
    functionName: 'owner',
  }) 
  const typedOwner = owner as `0x${string}` | undefined
  return {
    isOwner: Boolean(address && typedOwner && address === typedOwner),
    isLoading
  }
}

/**
 * Custom hook to fetch and derive if the current address is a guardian.
 * @returns isLoading and isGuardian flags.
 */
export function useIsGuardian() {
  const { address } = useAccount()
  const { data: guardians, isLoading } = useReadContract({
    address: recoverableAccountAddress,
    abi: recoverableAccountAbi,
    functionName: 'getGuardians'
  }) 
  const typedGuardians = guardians as `0x${string}`[] | undefined
  const isGuardian = Boolean(
    address &&
    typedGuardians &&
    typedGuardians.some((g) => g.toLowerCase() === address.toLowerCase())
  )
  return { isGuardian, isLoading }
}