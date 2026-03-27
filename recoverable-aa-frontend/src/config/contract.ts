export const recoverableAccountAddress = "0xC968B487f31Ad5632C675248aF5E9e4a00A6F61B"
export const recoverableAccountAbi = [
        {
            "type": "constructor",
            "inputs": [
                {
                    "name": "entryPoint",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "stateMutability": "nonpayable"
        },
        {
            "type": "receive",
            "stateMutability": "payable"
        },
        {
            "type": "function",
            "name": "addGuardian",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "approveRecovery",
            "inputs": [],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "approveRecoveryBySig",
            "inputs": [
                {
                    "name": "nonce",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "proposedOwner",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "signature",
                    "type": "bytes",
                    "internalType": "bytes"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "cancelRecovery",
            "inputs": [],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "domainSeparator",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "bytes32",
                    "internalType": "bytes32"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "eip712Domain",
            "inputs": [],
            "outputs": [
                {
                    "name": "fields",
                    "type": "bytes1",
                    "internalType": "bytes1"
                },
                {
                    "name": "name",
                    "type": "string",
                    "internalType": "string"
                },
                {
                    "name": "version",
                    "type": "string",
                    "internalType": "string"
                },
                {
                    "name": "chainId",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "verifyingContract",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "salt",
                    "type": "bytes32",
                    "internalType": "bytes32"
                },
                {
                    "name": "extensions",
                    "type": "uint256[]",
                    "internalType": "uint256[]"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "execute",
            "inputs": [
                {
                    "name": "dest",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "value",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "functionData",
                    "type": "bytes",
                    "internalType": "bytes"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "executeRecovery",
            "inputs": [],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "getCurrentRecoveryNonce",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getEntryPoint",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getGuardians",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "address[]",
                    "internalType": "address[]"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getPendingRecovery",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "tuple",
                    "internalType": "struct RecoverableAccount.RecoveryRequest",
                    "components": [
                        {
                            "name": "proposedOwner",
                            "type": "address",
                            "internalType": "address"
                        },
                        {
                            "name": "approvals",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "timelockEnd",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "executed",
                            "type": "bool",
                            "internalType": "bool"
                        },
                        {
                            "name": "cancelled",
                            "type": "bool",
                            "internalType": "bool"
                        }
                    ]
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getRecoveryApprovalDigest",
            "inputs": [
                {
                    "name": "nonce",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "proposedOwner",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "bytes32",
                    "internalType": "bytes32"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getRecoveryRequest",
            "inputs": [
                {
                    "name": "recoveryNonce",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "tuple",
                    "internalType": "struct RecoverableAccount.RecoveryRequest",
                    "components": [
                        {
                            "name": "proposedOwner",
                            "type": "address",
                            "internalType": "address"
                        },
                        {
                            "name": "approvals",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "timelockEnd",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "executed",
                            "type": "bool",
                            "internalType": "bool"
                        },
                        {
                            "name": "cancelled",
                            "type": "bool",
                            "internalType": "bool"
                        }
                    ]
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getRecoveryThreshold",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "getTimelock",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "stateMutability": "pure"
        },
        {
            "type": "function",
            "name": "hasApproved",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "recoveryNonce",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "bool",
                    "internalType": "bool"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "initiateRecovery",
            "inputs": [
                {
                    "name": "proposedOwner",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "isGuardian",
            "inputs": [
                {
                    "name": "user",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "bool",
                    "internalType": "bool"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "isValidSignature",
            "inputs": [
                {
                    "name": "msgHash",
                    "type": "bytes32",
                    "internalType": "bytes32"
                },
                {
                    "name": "signature",
                    "type": "bytes",
                    "internalType": "bytes"
                }
            ],
            "outputs": [
                {
                    "name": "magicValue",
                    "type": "bytes4",
                    "internalType": "bytes4"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "owner",
            "inputs": [],
            "outputs": [
                {
                    "name": "",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "removeGuardian",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "renounceOwnership",
            "inputs": [],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "setRecoveryThreshold",
            "inputs": [
                {
                    "name": "newRecoveryThreshold",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "transferOwnership",
            "inputs": [
                {
                    "name": "newOwner",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "validateUserOp",
            "inputs": [
                {
                    "name": "userOp",
                    "type": "tuple",
                    "internalType": "struct PackedUserOperation",
                    "components": [
                        {
                            "name": "sender",
                            "type": "address",
                            "internalType": "address"
                        },
                        {
                            "name": "nonce",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "initCode",
                            "type": "bytes",
                            "internalType": "bytes"
                        },
                        {
                            "name": "callData",
                            "type": "bytes",
                            "internalType": "bytes"
                        },
                        {
                            "name": "accountGasLimits",
                            "type": "bytes32",
                            "internalType": "bytes32"
                        },
                        {
                            "name": "preVerificationGas",
                            "type": "uint256",
                            "internalType": "uint256"
                        },
                        {
                            "name": "gasFees",
                            "type": "bytes32",
                            "internalType": "bytes32"
                        },
                        {
                            "name": "paymasterAndData",
                            "type": "bytes",
                            "internalType": "bytes"
                        },
                        {
                            "name": "signature",
                            "type": "bytes",
                            "internalType": "bytes"
                        }
                    ]
                },
                {
                    "name": "userOpHash",
                    "type": "bytes32",
                    "internalType": "bytes32"
                },
                {
                    "name": "missingAccountFunds",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "validationData",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "stateMutability": "nonpayable"
        },
        {
            "type": "event",
            "name": "EIP712DomainChanged",
            "inputs": [],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "GuardianAdded",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "GuardianRemoved",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "OwnershipTransferred",
            "inputs": [
                {
                    "name": "previousOwner",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                },
                {
                    "name": "newOwner",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "RecoveryApproved",
            "inputs": [
                {
                    "name": "guardian",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                },
                {
                    "name": "nonce",
                    "type": "uint256",
                    "indexed": true,
                    "internalType": "uint256"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "RecoveryCancelled",
            "inputs": [
                {
                    "name": "nonce",
                    "type": "uint256",
                    "indexed": true,
                    "internalType": "uint256"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "RecoveryExecuted",
            "inputs": [
                {
                    "name": "newOwner",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                },
                {
                    "name": "nonce",
                    "type": "uint256",
                    "indexed": true,
                    "internalType": "uint256"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "RecoveryInitiated",
            "inputs": [
                {
                    "name": "proposedOwner",
                    "type": "address",
                    "indexed": true,
                    "internalType": "address"
                },
                {
                    "name": "nonce",
                    "type": "uint256",
                    "indexed": true,
                    "internalType": "uint256"
                },
                {
                    "name": "timelockEnd",
                    "type": "uint256",
                    "indexed": false,
                    "internalType": "uint256"
                }
            ],
            "anonymous": false
        },
        {
            "type": "event",
            "name": "RecoveryThresholdSet",
            "inputs": [
                {
                    "name": "newThreshold",
                    "type": "uint256",
                    "indexed": false,
                    "internalType": "uint256"
                }
            ],
            "anonymous": false
        },
        {
            "type": "error",
            "name": "ECDSAInvalidSignature",
            "inputs": []
        },
        {
            "type": "error",
            "name": "ECDSAInvalidSignatureLength",
            "inputs": [
                {
                    "name": "length",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ]
        },
        {
            "type": "error",
            "name": "ECDSAInvalidSignatureS",
            "inputs": [
                {
                    "name": "s",
                    "type": "bytes32",
                    "internalType": "bytes32"
                }
            ]
        },
        {
            "type": "error",
            "name": "InvalidShortString",
            "inputs": []
        },
        {
            "type": "error",
            "name": "OwnableInvalidOwner",
            "inputs": [
                {
                    "name": "owner",
                    "type": "address",
                    "internalType": "address"
                }
            ]
        },
        {
            "type": "error",
            "name": "OwnableUnauthorizedAccount",
            "inputs": [
                {
                    "name": "account",
                    "type": "address",
                    "internalType": "address"
                }
            ]
        },
        {
            "type": "error",
            "name": "RecoverableAccount__AlreadyGuardian",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__CallFailed",
            "inputs": [
                {
                    "name": "",
                    "type": "bytes",
                    "internalType": "bytes"
                }
            ]
        },
        {
            "type": "error",
            "name": "RecoverableAccount__GuardianAlreadyApproved",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__GuardianNotFound",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__InsufficientApprovals",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__InvalidProposedOwner",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__InvalidRecoveryThreshold",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__NoPendingRecovery",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__NotFromEntryPoint",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__NotFromEntryPointOrOwner",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__OnlyGuardian",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__OnlyGuardianOrOwner",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__PayPrefundFailed",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__RecoveryAlreadyCancelled",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__RecoveryAlreadyExecuted",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__RecoveryAlreadyInitiated",
            "inputs": []
        },
        {
            "type": "error",
            "name": "RecoverableAccount__TimelockHasNotPassed",
            "inputs": []
        },
        {
            "type": "error",
            "name": "ReentrancyGuardReentrantCall",
            "inputs": []
        },
        {
            "type": "error",
            "name": "StringTooLong",
            "inputs": [
                {
                    "name": "str",
                    "type": "string",
                    "internalType": "string"
                }
            ]
        }
]