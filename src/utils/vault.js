import { set, get } from 'idb-keyval';
import { 
  generateAsymmetricKeyPair, 
  exportPublicKey, 
  deriveKeyFromSignature, 
  exportKey 
} from './crypto';
import { upsertUserProfile, getUserProfile } from '../config/supabase';
import { bufferToHex, hexToBuffer } from './format';

const VAULT_KEY_PREFIX = 'blockhealth_vault_';

/**
 * Initialize a user's secure vault
 * 1. Generates an ECDH key pair
 * 2. Stores the PRIVATE key in IndexedDB (persistence)
 * 3. Stores the PUBLIC key in Supabase (for doctors to find)
 */
export async function initializeVault(address) {
  try {
    const keyPair = await generateAsymmetricKeyPair();
    
    // Store Private Key in IndexedDB
    // For production, we'd encrypt this with a key derived from a wallet signature
    await set(`${VAULT_KEY_PREFIX}${address.toLowerCase()}`, keyPair.privateKey);
    
    // Export and Store Public Key in Supabase
    const publicKeyBuffer = await exportPublicKey(keyPair.publicKey);
    const publicKeyHex = bufferToHex(publicKeyBuffer);
    
    await upsertUserProfile(address, publicKeyHex);
    return true;
  } catch (err) {
    console.error('Vault initialization failed:', err);
    throw err;
  }
}

/**
 * Check if the user has an active vault
 */
export async function hasVault(address) {
  const profile = await getUserProfile(address);
  const localKey = await get(`${VAULT_KEY_PREFIX}${address.toLowerCase()}`);
  return !!(profile && localKey);
}

/**
 * Get the local private key from the vault
 */
export async function getVaultPrivateKey(address) {
  return await get(`${VAULT_KEY_PREFIX}${address.toLowerCase()}`);
}
