// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import {Script, console} from "forge-std/Script.sol";
import {TicTacToeGame} from "../src/TicTacToe.sol";

contract DeployTicTacToe is Script {
    function run() external {
        vm.startBroadcast();
        
        address player1 = msg.sender; 
        address player2 = 0x0987654321098765432109876543210987654321;
        address owner = msg.sender; 
        
        // Predicate Sepolia ServiceManager
        address predicateManager = 0xb4486F75129B0aa74F99b1B8B7b478Cd4c17e994;
        string memory policyID = "x-test-random"; 
        
        TicTacToeGame game = new TicTacToeGame(
            player1,
            player2,
            owner,
            predicateManager,
            policyID
        );
        
        console.log("TicTacToe game deployed at:", address(game));
        console.log("Player 1:", player1);
        console.log("Player 2:", player2);
        console.log("Owner:", owner);
        console.log("Predicate Manager:", predicateManager);
        console.log("Policy ID:", policyID);
        
        vm.stopBroadcast();
    }
}
