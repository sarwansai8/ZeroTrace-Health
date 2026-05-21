import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Upload an encrypted file blob to Supabase Storage
 */
export async function uploadEncryptedFile(bucket, path, encryptedBlob) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, encryptedBlob, {
      contentType: 'application/octet-stream',
      upsert: false,
    });

  if (error) throw error;
  return data;
}

/**
 * Download an encrypted file from Supabase Storage
 */
export async function downloadEncryptedFile(bucket, path) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .download(path);

  if (error) throw error;
  return data; // Returns a Blob
}

/**
 * Get public URL for a stored file
 */
export function getFileUrl(bucket, path) {
  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Insert medical record metadata into the database
 */
export async function insertRecordMetadata(record) {
  const { data, error } = await supabase
    .from('medical_records')
    .insert([record])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get all records for a patient wallet address
 */
export async function getPatientRecords(walletAddress) {
  const { data, error } = await supabase
    .from('medical_records')
    .select('*')
    .eq('patient_wallet', walletAddress.toLowerCase())
    .order('upload_date', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Get all records uploaded by a doctor
 */
export async function getDoctorRecords(walletAddress) {
  const { data, error } = await supabase
    .from('medical_records')
    .select('*')
    .eq('doctor_wallet', walletAddress.toLowerCase())
    .order('upload_date', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Create or update a user profile with their public encryption key
 */
export async function upsertUserProfile(walletAddress, publicKeyHex) {
  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({ 
      wallet_address: walletAddress.toLowerCase(), 
      public_key: publicKeyHex 
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get a user's public encryption key
 */
export async function getUserProfile(walletAddress) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('public_key')
    .eq('wallet_address', walletAddress.toLowerCase())
    .single();

  if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "no rows found"
  return data;
}

/**
 * Create or update a doctor profile
 */
export async function upsertDoctorProfile(profile) {
  const { data, error } = await supabase
    .from('doctor_profiles')
    .upsert({
      ...profile,
      wallet_address: profile.wallet_address.toLowerCase(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get a doctor's profile by wallet address
 */
export async function getDoctorProfile(walletAddress) {
  const { data, error } = await supabase
    .from('doctor_profiles')
    .select('*')
    .eq('wallet_address', walletAddress.toLowerCase())
    .single();

  if (error && error.code !== 'PGRST116') return null; // No profile is fine
  if (error) throw error;
  return data;
}

/**
 * List all registered doctor profiles (for Admin review)
 */
export async function getAllDoctorProfiles() {
  const { data, error } = await supabase
    .from('doctor_profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
