# TicTacToe with Predicate Integration

## How to Deploy and Run

1. **Environment Setup**
   ```bash
   cp .env.example .env
   # Add your PRIVATE_KEY and PREDICATE_API_KEY
   ```

2. **Install Dependencies**
   ```bash
   npm install
   forge install
   ```

3. **Deploy Contract**
   ```bash
   npm run deploy:sepolia
   ```

4. **Configure Predicate Dashboard**
   - Add contract address to Predicate dashboard
   - Create policy with ID "x-test-random"
   - Update CONTRACT_ADDRESS in demo.js if needed

5. **Run Demo**
   ```bash
   npm run demo
   ```
   
## How Onchain and Offchain Components Connect

The offchain component encodes function calls and requests attestations from Predicate API, while the smart contract validates these attestations using `_authorizeTransaction()` before executing moves. The integration ensures all game moves are policy-compliant through Predicate's attestation system.

## Improvements to Integration Experience

A TypeScript SDK with React hooks would improve developer experience, while caching identical attestations and batch evaluation would enhance performance. Policy versioning and compliance analytics would provide better production monitoring and testing capabilities.

## Issues

**Contract Verification Failure**: The demo successfully demonstrates the core Predicate integration pattern but encounters a contract verification issue. When the Predicate API returns a compliant attestation (`is_compliant: true`), the smart contract's `_authorizeTransaction()` call still reverts with `status: 0` and `data=null`. Why? 

The issue occurs even with:
- Valid Predicate API response with proper signatures
- Correct PredicateMessage array formatting
- Proper ServiceManager address for Sepolia
- Matching policy ID configuration

Example of the failure:
```
Predicate API response: {
  is_compliant: true,
  signers: [ '0xDAc74b6f9B3609E914c924eB87Adff87A30fcDf6' ],
  taskId: '66bab410-a73a-4f3e-bf58-e37b0eba047d'
}
Calling contract with PredicateMessage: [
  [ '0xDAc74b6f9B3609E914c924eB87Adff87A30fcDf6' ],
  [
    '0xa5676227070186ed04583dc3fb61814642704cbf9f1201ab3f5ce3620f43355753f3ff53227e2e28ac07ee4950a9e3bb4eb9db28edcb6bb940291aa362b2cfe71c'
  ],
  1755815217,
  '66bab410-a73a-4f3e-bf58-e37b0eba047d'
]
Contract call failed: transaction execution reverted 
(action="sendTransaction", data=null, reason=null, status=0)
```

I read the docs and followed API closely, maybe I am missing something? 

