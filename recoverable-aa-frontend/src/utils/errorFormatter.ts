// Format user friendly error messages
export function getUserFriendlyErrorMessage(errMsg: string): string {
  if (errMsg.includes("RecoverableAccount__AlreadyGuardian")) {
    return "This address is already a guardian."
  } else if (errMsg.includes("User denied")) {
    return "You rejected the transaction."
  } else {
    return "An unexpected error occurred."
  }
}