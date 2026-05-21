import { ethers } from "ethers";
import fs from "fs";

async function main() {
  console.log("🏥 Deploying HealthRecord contract locally...\n");

  // Load compiled artifact
  const artifactJson = fs.readFileSync("./src/artifacts/contracts/HealthRecord.sol/HealthRecord.json", "utf8");
  const artifact = JSON.parse(artifactJson);

  // Connect to local Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Use Hardhat node's first default account
  const signer = await provider.getSigner(0);

  // Deploy contract
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ HealthRecord deployed locally to:", address);

  // Update .env file if it exists
  const envPath = ".env";
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, "utf8");
    if (envContent.includes("VITE_CONTRACT_ADDRESS=")) {
      // Use regex to replace existing address including surrounding quotes if present
      envContent = envContent.replace(/VITE_CONTRACT_ADDRESS=["'][^"']*["']/, `VITE_CONTRACT_ADDRESS="${address}"`);
    } else {
      envContent += `\nVITE_CONTRACT_ADDRESS="${address}"`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log("📝 Updated .env with new contract address.");
  }

  // Write address to a local config so the frontend can use it without .env
  fs.writeFileSync("./src/config/localAddress.json", JSON.stringify({ address }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
