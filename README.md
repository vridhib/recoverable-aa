<!-- omit in toc -->
## Recoverable Account Abstraction
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Foundry](https://img.shields.io/badge/Built%20with-Foundry-FFDB1C.svg)](https://getfoundry.sh/)
[![Solidity](https://img.shields.io/badge/Solidity-^0.8.24-363636.svg)](https://soliditylang.org/)
[![Ethereum](https://img.shields.io/badge/Network-Sepolia-3C3C3D.svg)](https://sepolia.etherscan.io)


<!-- omit in toc -->
## Table of Contents
- [Overview](#overview)
- [Design Choices](#design-choices)
- [Status](#status)
  - [Possible Future Enhancements](#possible-future-enhancements)
- [Technical Stack](#technical-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
    - [For Only Viewing the Frontend Locally](#for-only-viewing-the-frontend-locally)
    - [To Optionally Deploy the Backend/Smart Contract Yourself](#to-optionally-deploy-the-backendsmart-contract-yourself)
  - [Clone the Repository](#clone-the-repository)
  - [View the Frontend (Dashboard)](#view-the-frontend-dashboard)
  - [Using the Dashboard](#using-the-dashboard)
  - [Deploy the Smart Contract (Sepolia)](#deploy-the-smart-contract-sepolia)
- [Diagrams \& Visuals](#diagrams--visuals)
  - [Recovery Flow](#recovery-flow)
  - [Recovery Dashboard Preview](#recovery-dashboard-preview)
- [Links And References](#links-and-references)
- [License](#license)


## Overview
This project demonstrates a smart contract wallet that implements ERC-4337 (Account Abstraction) with social recovery. The contract is controlled by an owner, but if the owner loses access, the owner can initiate a recovery request from another account. A guardian or set of guardians can approve a recovery request proposed by the owner (or anyone). After a 2‑day timelock and sufficient approvals, anyone can execute the recovery. The accompanying frontend dashboard offers a tabbed interface to separate the four main functionalities. First, the 'Info' tab allows users to see basic information about the account, including ownership and balance. Second, the 'Guardians' tab enables the owner to modify the guardian list and the recovery threshold (minimum number of guardian approvals). Third, the 'Recovery' tab displays a conditional interface (based on pending recovery existence) for recovery status, initiation, approval, execution, and cancellation. Lastly, the 'Wallet' tab shows an interface allowing the owner to send transactions (contract calls or plain ETH transfers) as well as EIP-1271 signature verification.


## Design Choices
This project extends the Cyfrin Updraft's Minimal Account Abstraction project. The RecoverableAccount contract design builds on the EIP-4337 standard for account abstraction and adds social recovery as its main feature. The contract requires at least one guardian as a safeguard mechanism. In the event that the owner loses access, anyone can initiate a recovery request by specifying a new owner. 

Guardians can then approve the proposal (either directly on‑chain or by signing an off‑chain EIP‑712 message). After the two-day timelock period has passed and after acquiring the minimum number of approvals (the recovery threshold), anyone can execute the recovery—and thus transfer ownership to the new owner. If a recovery request was maliciously or accidentally initiated, the guardians or the owner can cancel it at any time.

The contract also implements EIP‑1271 for smart contract signature verification and EIP‑712 for structured off‑chain approvals, enabling gas‑less guardian approvals.

For the account recovery dashboard demo, I used a single deployed contract for UI simplicity. However, the architecture is modular: all components read the contract address and ABI from a single configuration file. To support multiple accounts, I could inject a different address via a prop, React Context, or URL parameter without fundamentally changing the component logic. This is a potential UI extension that would support a user switching between their own accounts or viewing another user's account.


## Status
This project is an educational demonstration of a smart contract wallet with social recovery, built on ERC‑4337. It is not intended for production use without further security review and testing. The code is a demo of a potential use case for real-world applications and showcases account abstraction patterns.


### Possible Future Enhancements
- Support for multiple accounts via dynamic address selection
- Factory contract to deploy new recoverable accounts
- Integration with a relayer for gas‑less approvals
- More comprehensive test coverage and formal verification


## Technical Stack
- **Languages**: Solidity ^0.8.24, TypeScript
- **Framework**: Foundry
- **EIPs**: EIP-4337, EIP-712, EIP-1271
- **Frontend**: Vite, React, Wagmi, Viem, RainbowKit, TailwindCSS, TanStack Query


## Getting Started
To only view the Recoverable Account Abstraction frontend without cloning the repository, visit this link: https://recoverable-aa.vercel.app.

To view the Recoverable Account Abstraction frontend locally (and optionally deploy the smart contract yourself), follow the directions below. 

### Prerequisites
#### For Only Viewing the Frontend Locally
- Node.js (v18+) and npm
- A WalletConnect project ID (see [WalletConnect](https://dashboard.walletconnect.com/sign-in))
- A `.env` file for `recoverable-aa-frontend/`

#### To Optionally Deploy the Backend/Smart Contract Yourself
- [Foundry](https://getfoundry.sh/)
- A keystore account created with `cast wallet import` (see [Foundry Documentation](https://www.getfoundry.sh/cast/wallet-operations#create-a-keystore))
- An RPC URL for Sepolia (e.g., from [Alchemy](https://www.alchemy.com/) or [Infura](https://infura.io/))
- An Etherscan API key for contract verification (see [Etherscan](https://etherscan.io/login))
- A `.env` file for `recoverable-aa-backend/`


### Clone the Repository
```bash
git clone https://github.com/vridhib/recoverable-aa
cd recoverable-aa
```

### View the Frontend (Dashboard)
Copy the variable in `recoverable-aa-frontend/.env.example` to `recoverable-aa-frontend/.env` and fill in your WalletConnect project ID. This WalletConnect project ID is required for the frontend to function. 
```bash
VITE_WALLET_CONNECT_PROJECT_ID=your_wallet_connect_id
```
Then, run the following commands:
```bash
cd recoverable-aa-frontend
npm install
npm run dev
```
Now, open http://localhost:5173/ to view the dashboard. 


### Using the Dashboard
Connect your wallet (e.g., MetaMask) to view the dashboard. Visit the 'Info', 'Guardians', 'Recovery', and 'Wallet' to view the different functions. To see the recovery flow process in the UI, click on the 'Recovery' tab and initiate a recovery proposal.


### Deploy the Smart Contract (Sepolia)
To deploy the contract yourself, follow the directions below.

Copy the variables in `recoverable-aa-backend/.env.example` to `recoverable-aa-backend/.env` and fill in your values. Ensure that the burner wallet address is funded with SepoliaETH.
```
SEPOLIA_RPC_URL=your_rpc_url
ETHERSCAN_API_KEY=your_etherscan_key
BURNER_WALLET_ADDRESS=burner_wallet_address_associated_with_your_keystore_account
```

Modify `recoverable-aa-backend/Makefile` and replace `sepolia-deployer` with the name of your keystore account (e.g., `my-account`):
```Makefile
deploy-recoverable-account :; forge script script/DeployRecoverable.s.sol --rpc-url $(SEPOLIA_RPC_URL) --account sepolia-deployer --broadcast --verify --etherscan-api-key $(ETHERSCAN_API_KEY) -vvvv
```

Verify that the contracts compile properly and pass all tests:
```bash
cd recoverable-aa-backend
forge build
forge test
```

Deploy the RecoverableAccount contract:
```bash
make deploy-recoverable-account
```

Modify `recoverable-aa-frontend/src/config/contract.ts` and update `recoverableAccountAddress` to use your deployed contract address:
```ts
export const recoverableAccountAddress = "0xC968B487f31Ad5632C675248aF5E9e4a00A6F61B"
```


## Diagrams & Visuals
### Recovery Flow
```mermaid
sequenceDiagram
    actor User as Anyone
    participant Contract
    participant Owner
    participant Guardian

    User->>Contract: initiateRecovery(proposedOwner)
    Note over Contract: timelock starts
    Guardian->>Contract: approveRecovery() / approveRecoveryBySig()
    loop Until threshold reached
        Guardian->>Contract: approveRecovery()
    end
    Note over Contract: timelock passes
    User->>Contract: executeRecovery()
    Contract-->>Owner: ownership transferred
```

### Recovery Dashboard Preview
![Account Recovery Dashboard](./assets/recoverable-account-dashboard.png)
 

## Links And References
- [RecoverableAccount on Sepolia Etherscan](https://sepolia.etherscan.io/address/0xC968B487f31Ad5632C675248aF5E9e4a00A6F61B)
- [Cyfrin Updraft Course](https://updraft.cyfrin.io/courses/advanced-foundry)
- [Original Cyfrin Project](https://github.com/Cyfrin/minimal-account-abstraction)
- [Vercel Deployment Link](https://recoverable-aa.vercel.app)

## License
This project is licensed under the MIT License. See the [full license text](https://opensource.org/licenses/MIT) for details.