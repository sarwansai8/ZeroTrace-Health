const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
  const doctorAddress = process.env.DOCTOR_ADDRESS;
  const contractAddress = process.env.VITE_CONTRACT_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  if (!doctorAddress) {
    console.error("❌ Please set DOCTOR_ADDRESS in your command or .env");
    console.log("Usage: DOCTOR_ADDRESS=0x... npx hardhat run scripts/verify_doctor.js --network localhost");
    process.exit(1);
  }

  console.log(`🚀 Verifying doctor: ${doctorAddress}`);
  console.log(`📄 Contract: ${contractAddress}`);

  const HealthRecord = await ethers.getContractFactory("HealthRecord");
  const contract = await HealthRecord.attach(contractAddress);

  const tx = await contract.verifyDoctor(doctorAddress);
  console.log("⏳ Waiting for transaction confirmation...");
  await tx.wait();

  console.log(`✅ Success! ${doctorAddress} is now a verified doctor on-chain.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
