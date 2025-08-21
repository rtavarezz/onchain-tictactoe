// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import {PredicateClient} from "@predicate/contracts/src/mixins/PredicateClient.sol";
import {PredicateMessage} from "@predicate/contracts/src/interfaces/IPredicateClient.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract TicTacToeGame is PredicateClient, Ownable {
    address public player1;
    address public player2;
    string[3][3] public board;
    address public whosTurn;
    bool public gameOver;
    string public winner;

    event MoveMade(address player, uint256 x, uint256 y, string symbol);
    event GameEnded(string winner);

    constructor(
        address _player1, 
        address _player2,
        address _owner,
        address _predicateManager,
        string memory _policyID
    ) Ownable(_owner) {
        player1 = _player1;
        player2 = _player2;
        whosTurn = _player1;
        gameOver = false;
        winner = "";
        
        _initPredicateClient(_predicateManager, _policyID);
        
        for (uint256 i = 0; i < 3; i++) {
            for (uint256 j = 0; j < 3; j++) {
                board[i][j] = "";
            }
        }
    }

    modifier playerOnly() {
        require(msg.sender == whosTurn, "Not your turn");
        _;
    }

    function makeMove(uint256 x, uint256 y, PredicateMessage calldata _message) public payable playerOnly {
        bytes memory encodedSigAndArgs = abi.encodeWithSignature("_makeMove(uint256,uint256)", x, y);
        require(
            _authorizeTransaction(_message, encodedSigAndArgs, msg.sender, msg.value),
            "TicTacToe: unauthorized transaction"
        );
        
        _makeMove(x, y);
    }

    function _makeMove(uint256 x, uint256 y) internal {
        require(x < 3 && y < 3, "Invalid coordinates");
        require(bytes(board[x][y]).length == 0, "Cell already occupied");
        require(!gameOver, "Game is over");

        string memory symbol;
        if (whosTurn == player1) {
            board[x][y] = "X";
            symbol = "X";
            whosTurn = player2;
        } else {
            board[x][y] = "O";
            symbol = "O";
            whosTurn = player1;
        }

        emit MoveMade(msg.sender, x, y, symbol);

        string memory gameResult = checkGameOver();
        if (keccak256(bytes(gameResult)) == keccak256(bytes("X")) || 
            keccak256(bytes(gameResult)) == keccak256(bytes("O"))) {
            gameOver = true;
            winner = gameResult;
            emit GameEnded(winner);
        } else if (keccak256(bytes(gameResult)) == keccak256(bytes("Draw"))) {
            gameOver = true;
            winner = "Draw";
            emit GameEnded("Draw");
        }
    }

    function checkGameOver() public view returns (string memory) {
        // Check rows
        for (uint256 i = 0; i < 3; i++) {
            if (bytes(board[i][0]).length > 0 &&
                keccak256(abi.encodePacked(board[i][0])) == keccak256(abi.encodePacked(board[i][1])) &&
                keccak256(abi.encodePacked(board[i][1])) == keccak256(abi.encodePacked(board[i][2]))) {
                return board[i][0];
            }
        }

        // Check columns
        for (uint256 j = 0; j < 3; j++) {
            if (bytes(board[0][j]).length > 0 &&
                keccak256(abi.encodePacked(board[0][j])) == keccak256(abi.encodePacked(board[1][j])) &&
                keccak256(abi.encodePacked(board[1][j])) == keccak256(abi.encodePacked(board[2][j]))) {
                return board[0][j];
            }
        }

        // Check main diagonal
        if (bytes(board[0][0]).length > 0 &&
            keccak256(abi.encodePacked(board[0][0])) == keccak256(abi.encodePacked(board[1][1])) &&
            keccak256(abi.encodePacked(board[1][1])) == keccak256(abi.encodePacked(board[2][2]))) {
            return board[0][0];
        }

        // Check anti-diagonal
        if (bytes(board[0][2]).length > 0 &&
            keccak256(abi.encodePacked(board[0][2])) == keccak256(abi.encodePacked(board[1][1])) &&
            keccak256(abi.encodePacked(board[1][1])) == keccak256(abi.encodePacked(board[2][0]))) {
            return board[0][2];
        }

        // Check for draw
        bool boardFull = true;
        for (uint256 i = 0; i < 3; i++) {
            for (uint256 j = 0; j < 3; j++) {
                if (bytes(board[i][j]).length == 0) {
                    boardFull = false;
                    break;
                }
            }
            if (!boardFull) break;
        }

        if (boardFull) {
            return "Draw";
        }

        return "Not Over";
    }

    function getBoard() public view returns (string[3][3] memory) {
        return board;
    }

    function getCurrentPlayer() public view returns (address) {
        return whosTurn;
    }

    function isGameOver() public view returns (bool) {
        return gameOver;
    }

    function getWinner() public view returns (string memory) {
        return winner;
    }

    // Admin functions for Predicate management
    function setPolicy(string memory _policyID) external onlyOwner {
        _setPolicy(_policyID);
    }

    function setPredicateManager(address _predicateManager) external onlyOwner {
        _setPredicateManager(_predicateManager);
    }
}