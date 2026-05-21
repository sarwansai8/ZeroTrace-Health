/**
 * Web Crypto API wrappers for AES-GCM encryption/decryption
 */

/**
 * Generate a random AES-GCM 256-bit symmetric key
 */
export async function generateEncryptionKey() {
  return await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // extractable
    ['encrypt', 'decrypt']
  );
}

/**
 * Export a CryptoKey to raw bytes (for storage)
 */
export async function exportKey(key) {
  const raw = await window.crypto.subtle.exportKey('raw', key);
  return new Uint8Array(raw);
}

/**
 * Import raw bytes back into a CryptoKey
 */
export async function importKey(rawKeyBytes) {
  return await window.crypto.subtle.importKey(
    'raw',
    rawKeyBytes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a file (ArrayBuffer) using AES-GCM
 * Returns: { ciphertext: ArrayBuffer, iv: Uint8Array }
 */
export async function encryptFile(fileBuffer, key) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    fileBuffer
  );
  return { ciphertext, iv };
}

/**
 * Decrypt ciphertext back to original file bytes
 */
export async function decryptFile(ciphertext, key, iv) {
  return await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
}

/**
 * Derive an encryption key from a wallet signature using PBKDF2
 * This replaces the deprecated MetaMask eth_getEncryptionPublicKey
 */
export async function deriveKeyFromSignature(signature) {
  const encoder = new TextEncoder();
  const sigBytes = encoder.encode(signature);

  // Import signature as base key material
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    sigBytes,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Derive AES key using PBKDF2
  const salt = encoder.encode('blockhealth-chain-v1');
  return await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Pack encrypted data + IV + encrypted key into a single blob for storage
 * Format: [4 bytes IV length][IV][4 bytes key length][encrypted key][ciphertext]
 */
export function packEncryptedData(ciphertext, iv, encryptedKeyBytes) {
  const ivLen = new Uint32Array([iv.length]);
  const keyLen = new Uint32Array([encryptedKeyBytes.length]);

  const totalLen = 4 + iv.length + 4 + encryptedKeyBytes.length + ciphertext.byteLength;
  const result = new Uint8Array(totalLen);
  let offset = 0;

  result.set(new Uint8Array(ivLen.buffer), offset); offset += 4;
  result.set(iv, offset); offset += iv.length;
  result.set(new Uint8Array(keyLen.buffer), offset); offset += 4;
  result.set(encryptedKeyBytes, offset); offset += encryptedKeyBytes.length;
  result.set(new Uint8Array(ciphertext), offset);

  return result;
}

/**
 * Unpack stored blob back into components
 */
export function unpackEncryptedData(buffer) {
  const view = new DataView(buffer instanceof ArrayBuffer ? buffer : buffer.buffer);
  let offset = 0;

  const ivLen = view.getUint32(offset, true); offset += 4;
  const iv = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer, offset, ivLen); offset += ivLen;

  const keyLen = view.getUint32(offset, true); offset += 4;
  const encryptedKeyBytes = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer, offset, keyLen); offset += keyLen;

  const ciphertext = (buffer instanceof ArrayBuffer ? buffer : buffer.buffer).slice(offset);

  return { iv, encryptedKeyBytes, ciphertext };
}

/**
 * Encrypt the symmetric key with a derived key (for storage)
 */
export async function encryptSymmetricKey(symmetricKey, derivedKey) {
  const rawKey = await exportKey(symmetricKey);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    derivedKey,
    rawKey
  );
  // Pack IV + encrypted key together
  const result = new Uint8Array(12 + encrypted.byteLength);
  result.set(iv, 0);
  result.set(new Uint8Array(encrypted), 12);
  return result;
}

/**
 * Decrypt the symmetric key using the derived key
 */
export async function decryptSymmetricKey(encryptedKeyData, derivedKey) {
  const iv = encryptedKeyData.slice(0, 12);
  const encryptedKey = encryptedKeyData.slice(12);
  const rawKey = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    derivedKey,
    encryptedKey
  );
  return await importKey(new Uint8Array(rawKey));
}
/**
 * Derive an AES-GCM key from a shared secret (ECDH)
 */
export async function deriveKeyFromSharedSecret(sharedSecret) {
  return await window.crypto.subtle.importKey(
    'raw',
    sharedSecret,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Generate an ECDH P-256 key pair
 */
export async function generateAsymmetricKeyPair() {
  return await window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );
}

/**
 * Export a public key to SPKI format
 */
export async function exportPublicKey(key) {
  const exported = await window.crypto.subtle.exportKey('spki', key);
  return new Uint8Array(exported);
}

/**
 * Import a public key from SPKI format
 */
export async function importPublicKey(spkiBytes) {
  return await window.crypto.subtle.importKey(
    'spki',
    spkiBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    []
  );
}

/**
 * Derive bits from ECDH keys
 */
export async function deriveSharedSecret(privateKey, publicKey) {
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'ECDH', public: publicKey },
    privateKey,
    256
  );
  return new Uint8Array(bits);
}

/**
 * Encrypt a string using AES-GCM
 * Returns base64 encoded string: "iv_base64:ciphertext_base64"
 */
export async function encryptString(text, key) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );

  const ivBase64 = btoa(String.fromCharCode(...iv));
  const cipherBase64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));
  
  return `${ivBase64}:${cipherBase64}`;
}

/**
 * Decrypt a base64 string back to original text
 */
export async function decryptString(encryptedStr, key) {
  if (!encryptedStr.includes(':')) return encryptedStr; // Handle legacy plain text

  try {
    const [ivBase64, cipherBase64] = encryptedStr.split(':');
    
    const iv = new Uint8Array(atob(ivBase64).split('').map(c => c.charCodeAt(0)));
    const ciphertext = new Uint8Array(atob(cipherBase64).split('').map(c => c.charCodeAt(0)));

    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (err) {
    console.error('Decryption failed:', err);
    return 'Decryption Error (Access Denied or Corrupt)';
  }
}
