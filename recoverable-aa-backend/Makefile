-include .env

.PHONY: all test clean deploy fund help install snapshot format anvil scopefile flatten encryptKey

all: remove install build

# Clean the repo
clean :; forge clean

# Remove modules
remove :; rm -rf .gitmodules && rm -rf .git/modules/* && rm -rf lib && touch .gitmodules && git add . && git commit -m "modules"

install :; forge install foundry-rs/forge-std@v1.8.2 && forge install openzeppelin/openzeppelin-contracts@v5.0.2 && forge install eth-infinitism/account-abstraction@v0.7.0 && forge install cyfrin/foundry-era-contracts@0.0.3 && forge install cyfrin/foundry-devops@0.2.2

# Update Dependencies
update:; forge update

format :; forge fmt

anvil :; anvil -m 'test test test test test test test test test test test junk' --steps-tracing --block-time 1

build:; forge build 

test :; forge test

deploy-recoverable-account :; forge script script/DeployRecoverable.s.sol --rpc-url $(SEPOLIA_RPC_URL) --account sepolia-deployer --broadcast --verify --etherscan-api-key $(ETHERSCAN_API_KEY) -vvvv
