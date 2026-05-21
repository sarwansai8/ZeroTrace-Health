/**
 * SHA-256 file hashing utilities for tamper detection
 */

/**
 * Generate SHA-256 hash of a file or ArrayBuffer
 * Returns 0x-prefixed hex string (matches Solidity bytes32 format)
 */
export async function generateFileHash(input) {
  let buffer;

  if (input instanceof File) {
    buffer = await input.arrayBuffer();
  } else if (input instanceof ArrayBuffer) {
    buffer = input;
  } else if (input instanceof Uint8Array) {
    buffer = input.buffer;
  } else {
    throw new Error('Input must be a File, ArrayBuffer, or Uint8Array');
  }

  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verify file integrity by comparing current hash with blockchain hash
 */
export async function verifyIntegrity(fileData, blockchainHash) {
  const currentHash = await generateFileHash(fileData);
  const normalizedBlockchain = blockchainHash.toLowerCase();
  const normalizedCurrent = currentHash.toLowerCase();

  return {
    verified: normalizedCurrent === normalizedBlockchain,
    currentHash: normalizedCurrent,
    storedHash: normalizedBlockchain,
  };
}

/**
 * Convert a hex string to bytes32 format for Solidity
 */
export function toBytes32(hexString) {
  if (!hexString.startsWith('0x')) {
    hexString = '0x' + hexString;
  }
  // Pad to 66 characters (0x + 64 hex chars)
  return hexString.padEnd(66, '0');
}
