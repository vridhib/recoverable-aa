// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {RecoverableAccount} from "../src/RecoverableAccount.sol";
import {HelperConfig} from "./HelperConfig.s.sol";

contract DeployRecoverable is Script {
    function run() public {
        deployRecoverableAccount();
    }

    function deployRecoverableAccount() public returns (HelperConfig, RecoverableAccount) {
        HelperConfig helperConfig = new HelperConfig();
        HelperConfig.NetworkConfig memory config = helperConfig.getConfig();

        vm.startBroadcast(config.account);
        RecoverableAccount recoverableAccount = new RecoverableAccount(config.entryPoint);
        vm.stopBroadcast();

        return (helperConfig, recoverableAccount);
    }
}