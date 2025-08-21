/**
 * Handles TicTacToe game interactions with Predicate attestations
 */

const { ethers } = require('ethers');
require('dotenv').config();

const SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
const PREDICATE_API_URL = 'https://api.predicate.io/v1/task'; // Use production API where policy is configured
const SEPOLIA_CHAIN_ID = 11155111;

const TIC_TAC_TOE_ABI = [
  "function makeMove(uint256 x, uint256 y, tuple(address[] signers, bytes[] signatures, uint256 expiryBlock, string taskId) _message) external payable",
  "function getBoard() external view returns (string[3][3] memory)",
  "function getCurrentPlayer() external view returns (address)",
  "function isGameOver() external view returns (bool)",
  "function player1() external view returns (address)",
  "function player2() external view returns (address)"
];

class PredicateIntegration {
  constructor(contractAddress, privateKey, apiKey) {
    this.contractAddress = contractAddress;
    this.provider = new ethers.JsonRpcProvider(SEPOLIA_RPC);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.contract = new ethers.Contract(contractAddress, TIC_TAC_TOE_ABI, this.wallet);
    this.apiKey = apiKey;
  }

  /**
   * Get Predicate attestation for a move
   */
  async getAttestation(x, y, playerAddress) {
    // Encode the INTERNAL function that the predicated function calls
    const iface = new ethers.Interface(["function _makeMove(uint256,uint256)"]);
    const encodedData = iface.encodeFunctionData("_makeMove", [x, y]);
    
    console.log('Making Predicate API request:', {
      from: playerAddress,
      to: this.contractAddress,
      data: encodedData,
      msg_value: "0",
      chain_id: SEPOLIA_CHAIN_ID
    });
    
    const response = await fetch(PREDICATE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey
      },
      body: JSON.stringify({
        from: playerAddress,
        to: this.contractAddress,
        data: encodedData,
        msg_value: "0",
        chain_id: SEPOLIA_CHAIN_ID
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Predicate API error: ${response.status} - ${error}`);
    }

    return await response.json();
  }

  /**
   * Execute a move with Predicate verification
   */
  async makeMove(x, y) {
    try {
      // Get attestation from Predicate
      const attestation = await this.getAttestation(x, y, this.wallet.address);
      
      console.log('Predicate API response:', {
        is_compliant: attestation.is_compliant,
        signers: attestation.signers,
        taskId: attestation.task_id
      });
      
      if (!attestation.is_compliant) {
        throw new Error('Move rejected by policy');
      }

      // Format for contract call - match contract struct exactly
      const predicateMessage = [
        attestation.signers,           // address[] signers
        attestation.signature,         // bytes[] signatures  
        attestation.expiry_block,      // uint256 expiryBlock
        attestation.task_id            // string taskId
      ];

      console.log('Calling contract with PredicateMessage:', predicateMessage);

      // Execute transaction with explicit gas settings
      const tx = await this.contract.makeMove(x, y, predicateMessage, {
        gasLimit: 300000, // Set explicit gas limit
        gasPrice: await this.provider.getFeeData().then(f => f.gasPrice)
      });
      const receipt = await tx.wait();
      
      return {
        success: true,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber
      };

    } catch (error) {
      console.log('Contract call failed:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get current game state
   */
  async getGameState() {
    const [board, currentPlayer, gameOver, player1, player2] = await Promise.all([
      this.contract.getBoard(),
      this.contract.getCurrentPlayer(),
      this.contract.isGameOver(),
      this.contract.player1(),
      this.contract.player2()
    ]);

    return { board, currentPlayer, gameOver, player1, player2 };
  }

  /**
   * Demonstrate transaction without Predicate (should fail)
   */
  async attemptMoveWithoutPredicate(x, y) {
    try {
      // should fail because no valid PredicateMessage
      const dummyMessage = [
        [],
        [],
        0,
        "dummy"
      ];
      
      const tx = await this.contract.makeMove(x, y, dummyMessage);
      await tx.wait();
      
      return { success: true, message: "Unexpectedly succeeded" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = { PredicateIntegration };