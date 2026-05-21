const hre = require("hardhat");

async function main() {
  console.log("🏥 Deploying HealthRecord contract to Polygon Amoy...\n");

  const HealthRecord = await hre.ethers.getContractFactory("HealthRecord");
  const contract = await HealthRecord.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ HealthRecord deployed to:", address);
  console.log("\n📋 Add this to your .env file:");
  console.log(`VITE_CONTRACT_ADDRESS=${address}`);
  console.log("\n🔗 View on Polygonscan:");
  console.log(`https://amoy.polygonscan.com/address/${address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
