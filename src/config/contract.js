import { ethers } from 'ethers';

// HealthRecord Contract ABI — generated from Solidity compilation
export const HEALTH_RECORD_ABI = [
  // Events
  "event RecordAdded(address indexed patient, bytes32 documentHash, address indexed doctor, uint256 timestamp)",
  "event AccessGranted(address indexed patient, address indexed doctor)",
  "event AccessRevoked(address indexed patient, address indexed doctor)",
  "event DoctorVerified(address indexed doctor)",
  "event DoctorUnverified(address indexed doctor)",

  // View functions
  "function owner() view returns (address)",
  "function verifiedDoctors(address) view returns (bool)",
  "function patientApprovedDoctor(address, address) view returns (bool)",
  "function getRecords(address _patient) view returns (tuple(bytes32 documentHash, uint256 timestamp, address doctor)[])",
  "function getRecordCount(address _patient) view returns (uint256)",
  "function isAuthorized(address _patient, address _doctor) view returns (bool)",
  "function getAuthorizedDoctors(address _patient) view returns (address[])",
  "function isDoctorVerified(address _doctor) view returns (bool)",

  // State-changing functions
  "function verifyDoctor(address _doctor)",
  "function unverifyDoctor(address _doctor)",
  "function grantAccess(address _doctor)",
  "function revokeAccess(address _doctor)",
  "function addRecord(address _patient, bytes32 _documentHash)",
  "function transferOwnership(address _newOwner)",
];

// Contract address — set after deployment
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3';

/**
 * Get a read-only contract instance (no signer needed)
 */
export function getReadContract(provider) {
  if (!CONTRACT_ADDRESS) {
    console.warn('Contract address not set. Add VITE_CONTRACT_ADDRESS to .env');
    return null;
  }
  return new ethers.Contract(CONTRACT_ADDRESS, HEALTH_RECORD_ABI, provider);
}

/**
 * Get a read-write contract instance (requires signer)
 */
export function getWriteContract(signer) {
  if (!CONTRACT_ADDRESS) {
    console.warn('Contract address not set. Add VITE_CONTRACT_ADDRESS to .env');
    return null;
  }
  return new ethers.Contract(CONTRACT_ADDRESS, HEALTH_RECORD_ABI, signer);
}
