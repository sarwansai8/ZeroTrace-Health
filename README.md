# Vibhav (BlockHealth Chain)

A decentralized healthcare management system using Polygon (Hardhat), Supabase, and React.

## 🚀 Setup Instructions

To resolve the errors you are seeing, please follow these steps:

### 1. Initialize Supabase Schema
The app requires specific database tables to function.
1. Go to your **Supabase Dashboard**.
2. Open the **SQL Editor**.
3. Copy and paste the contents of [supabase_schema.sql](./supabase_schema.sql) into the editor.
4. Click **Run**.
5. Once complete, you can run the seed script locally to add mock data:
   ```bash
   node scripts/seed.js
   ```

### 2. Start the Blockchain Node
The dApp connects to a local Ethereum node for smart contract interactions.
1. Open a **new terminal window**.
2. Run the following command and keep it running:
   ```bash
   npx hardhat node
   ```
3. In your MetaMask, ensure you are connected to the **Hardhat Localhost** network:
   - **RPC URL**: `http://127.0.0.1:8545/`
   - **Chain ID**: `31337` (or `0x7A69` in hex)

### 3. Deploy Smart Contracts (Optional)
If you haven't deployed the contracts to your local node yet:
```bash
npx hardhat run scripts/deploy.js --network localhost
```
Ensure the contract address in your `.env` matches the deployed address.

### 4. Run Development Server
```bash
npm run dev
```

## 🏛 System Architecture

Vibhav follows a **decentralized, privacy-first architecture** designed to ensure that clinical data remains confidential even from the platform operators.

1.  **Client-Side Encryption**: Medical records are encrypted in the user's browser using AES-GCM 256-bit encryption.
2.  **Zero-Knowledge Key Exchange**: A symmetric key is generated for each record and then secured for the patient using ECDH (Elliptic Curve Diffie-Hellman) key exchange.
3.  **Decentralized Storage**: The encrypted payload is stored on IPFS (InterPlanetary File System), ensuring persistence and censorship resistance.
4.  **Blockchain Integrity**: Only the cryptographic hash (SHA-256) of the original document is stored on the Polygon blockchain, acting as an immutable "tamper-evident" seal.

## 🔒 Security Model

The system utilizes industry-standard cryptographic primitives:
- **Encryption**: AES-GCM (Advanced Encryption Standard with Galois/Counter Mode) for authenticated encryption.
- **Key Derivation**: PBKDF2 (Password-Based Key Derivation Function 2) with 100,000 iterations to derive keys from Ethereum signatures.
- **Identity**: Sign-In With Ethereum (SIWE) for cryptographically verified user sessions.
- **Access Control**: On-chain Role-Based Access Control (RBAC) managed by the `HealthRecord` smart contract.

## 🛠 Features
- **Zero-Trust Privacy**: Clinical data is NEVER stored in plaintext.
- **On-Chain Verification**: Real-time tamper detection using blockchain-stored hashes.
- **Role-Based Access**: Specialized dashboards for Patients, Doctors, and Admins.
- **Immutable Audit Log**: Transparent history of all access grants and record additions.

## 📁 Repository Structure
- `/contracts`: Solidity smart contracts for governance and integrity.
- `/src/context`: Wallet and session management using Ethers.js.
- `/src/utils`: Cryptography (Web Crypto API) and IPFS integration.
- `/src/pages`: Responsive React views with professional-grade UI.
- `/supabase_schema.sql`: Hardened database policies (RLS).
