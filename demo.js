/**
 * TicTacToe Predicate Integration Demo
 * 
 * Predicate integration showing policy enforcement 
 * and attestation verification.
 */

const { PredicateIntegration } = require('./src/attestations');
const { ethers } = require('ethers');
require('dotenv').config();

// Config Sepolia deployment
const CONTRACT_ADDRESS = '0xb8f27c8f79d3FC152c2b05E9Aa595f49540e1240';
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const PREDICATE_API_KEY = process.env.PREDICATE_API_KEY;

const CONTRACT_ABI = [
  "function getBoard() external view returns (string[3][3] memory)",
  "function getCurrentPlayer() external view returns (address)",
  "function isGameOver() external view returns (bool)",
  "function player1() external view returns (address)",
  "function player2() external view returns (address)",
  "function owner() external view returns (address)"
];

async function demonstrateIntegration() {
  console.log('TicTacToe Predicate Integration Demo');
  console.log('====================================\n');

  if (!PRIVATE_KEY || !PREDICATE_API_KEY) {
    console.error('Error: Missing environment variables. Check your .env file.');
    process.exit(1);
  }

  const integration = new PredicateIntegration(
    CONTRACT_ADDRESS,
    PRIVATE_KEY, 
    PREDICATE_API_KEY
  );

  try {
    // Contract configuration check
    await checkContractConfiguration();
    console.log('\n' + '='.repeat(60) + '\n');
    // Display initial game state
    console.log('Initial Game State:');
    const gameState = await integration.getGameState();
    displayBoard(gameState.board);
    console.log(`Current Player: ${gameState.currentPlayer}`);
    console.log(`Game Over: ${gameState.gameOver}\n`);

    console.log('=== END-TO-END FLOW DEMO ===\n');
    
    const testMove = [0, 0]; // Same move for both tests
    
    // Test 1: Transaction failing without valid PredicateMessage
    console.log('Test 1: Same transaction WITHOUT PredicateMessage');
    console.log(`Attempting move at position (${testMove[0]}, ${testMove[1]}) without Predicate attestation`);
    console.log('Expected: Transaction should fail\n');
    
    const failResult = await integration.attemptMoveWithoutPredicate(testMove[0], testMove[1]);
    if (failResult.success) {
      console.log('WARNING: Unexpected success - security issue!');
    } else {
      console.log('RESULT: Transaction correctly rejected');
      console.log('Error:', failResult.error.substring(0, 100));
    }
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 2: Same transaction succeeding with valid PredicateMessage
    console.log('Test 2: SAME transaction WITH PredicateMessage');
    console.log(`Attempting identical move at position (${testMove[0]}, ${testMove[1]}) WITH Predicate attestation`);
    console.log('Expected: Policy evaluation then success/failure based on compliance\n');
    
    let attempts = 0;
    const maxAttempts = 5;
    
    while (attempts < maxAttempts) {
      attempts++;
      console.log(`Attempt ${attempts}:`);
      
      const successResult = await integration.makeMove(testMove[0], testMove[1]);
      
      if (successResult.success) {
        console.log('RESULT: Transaction succeeded with valid PredicateMessage!');
        console.log(`Transaction Hash: ${successResult.txHash}`);
        console.log(`Block Number: ${successResult.blockNumber}`);
        
        // Show updated board
        const newGameState = await integration.getGameState();
        console.log('\nUpdated Game State:');
        displayBoard(newGameState.board);
        
        console.log('\n*** END-TO-END DEMONSTRATION COMPLETE ***');
        console.log('SUCCESS: Same transaction failed without PredicateMessage');
        console.log('SUCCESS: Same transaction succeeded with valid PredicateMessage');
        break;
        
      } else {
        console.log('RESULT: Move rejected by policy (random 50% chance)');
        console.log('Reason:', successResult.error.substring(0, 100));
        
        if (attempts < maxAttempts) {
          console.log(`Retrying... (${maxAttempts - attempts} attempts remaining)\n`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          console.log('\n*** POLICY ENFORCEMENT DEMONSTRATION ***');
          console.log('Same transaction failed without PredicateMessage');
          console.log('Transaction with PredicateMessage was evaluated by policy');
          console.log('Random policy rejected transaction (this demonstrates policy control)');
          console.log('\nNote: Random policy has 50% success rate - run demo again to see success');
        }
      }
    }

  } catch (error) {
    console.error('Demo failed:', error.message);
    
    if (error.message.includes('failed to get policy ID')) {
      console.log('\nSetup Required:');
      console.log('1. Deploy contract to Sepolia testnet');
      console.log('2. Add contract address to Predicate dashboard');
      console.log('3. Configure policy in dashboard');
      console.log('4. Update CONTRACT_ADDRESS in this file');
    }
  }

  console.log('\nDemo Complete');
}

/**
 * Check contract config and player permissions
 */
async function checkContractConfiguration() {
  console.log('Contract Configuration Check');
  console.log('============================\n');

  const provider = new ethers.JsonRpcProvider('https://ethereum-sepolia-rpc.publicnode.com');
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  const wallet = new ethers.Wallet(PRIVATE_KEY);

  try {
    const [player1, player2, owner, currentPlayer, gameOver] = await Promise.all([
      contract.player1(),
      contract.player2(),
      contract.owner(),
      contract.getCurrentPlayer(),
      contract.isGameOver()
    ]);

    console.log('Contract Address:', CONTRACT_ADDRESS);
    console.log('Player 1:', player1);
    console.log('Player 2:', player2);
    console.log('Owner:', owner);
    console.log('Current Turn:', currentPlayer);
    console.log('Game Over:', gameOver);
    console.log('Your Wallet:', wallet.address);
    console.log();

    // Permission analysis
    const isPlayer1 = wallet.address.toLowerCase() === player1.toLowerCase();
    const isPlayer2 = wallet.address.toLowerCase() === player2.toLowerCase();
    const isOwner = wallet.address.toLowerCase() === owner.toLowerCase();
    const yourTurn = wallet.address.toLowerCase() === currentPlayer.toLowerCase();

    console.log('Permission Analysis:');
    console.log('You are Player 1:', isPlayer1 ? 'YES' : 'NO');
    console.log('You are Player 2:', isPlayer2 ? 'YES' : 'NO');
    console.log('You are Owner:', isOwner ? 'YES' : 'NO');
    console.log('Your Turn:', yourTurn ? 'YES' : 'NO');
    console.log();

    if (!yourTurn) {
      console.log('WARNING: Not your turn - demo may fail');
      console.log('Current player must make the next move');
    } else {
      console.log('Configuration valid - ready for demo');
    }

  } catch (error) {
    console.error('Error checking contract:', error.message);
    throw error;
  }
}

function displayBoard(board) {
  console.log('   0   1   2');
  for (let i = 0; i < 3; i++) {
    const row = board[i].map(cell => cell === '' ? ' ' : cell).join(' | ');
    console.log(`${i}  ${row}`);
    if (i < 2) console.log('  ---|---|---');
  }
  console.log();
}

// Run the demo
if (require.main === module) {
  demonstrateIntegration()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Demo error:', error);
      process.exit(1);
    });
}

module.exports = { demonstrateIntegration };