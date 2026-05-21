import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Setup environment
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const MOCK_PATIENT = "0x70997970c51812dc3a010c7d01b50e0d17dc79ee";
const MOCK_DOCTOR = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";

const sampleRecords = [
  {
    patient_wallet: MOCK_PATIENT.toLowerCase(),
    doctor_wallet: MOCK_DOCTOR.toLowerCase(),
    file_cid: "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3v6y6ya43vth66m",
    encrypted_symmetric_key: "0102030405060708090a0b0c0d0e0f",
    file_name: "Annual_Checkup_Report.pdf",
    diagnosis: "General health scan. Patient shows good cardiovascular fitness.",
    record_type: "General",
    vitals_json: { bp_systolic: 118, bpm: 72, temp: 98.4 },
  },
  {
    patient_wallet: MOCK_PATIENT.toLowerCase(),
    doctor_wallet: MOCK_DOCTOR.toLowerCase(),
    file_cid: "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3v6y6ya43vth66m",
    encrypted_symmetric_key: "0102030405060708090a0b0c0d0e0f",
    file_name: "Cardiac_Stress_Test.pdf",
    diagnosis: "Follow-up stress test. Slight arrhythmia detected under peak load.",
    record_type: "Cardiology",
    vitals_json: { bp_systolic: 145, bpm: 115, temp: 99.1 },
  },
  {
    patient_wallet: MOCK_PATIENT.toLowerCase(),
    doctor_wallet: MOCK_DOCTOR.toLowerCase(),
    file_cid: "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3v6y6ya43vth66m",
    encrypted_symmetric_key: "0102030405060708090a0b0c0d0e0f",
    file_name: "Lab_Results_Blood.pdf",
    diagnosis: "Normal metabolic panel. Cholesterol levels within the acceptable range.",
    record_type: "Lab Report",
    vitals_json: { bp_systolic: 120, bpm: 68, temp: 98.2 },
  }
];

async function seed() {
  console.log('🌱 Starting database seed...');

  try {
    // 1. Insert Profile
    console.log('👤 Upserting mock patient vault...');
    await supabase.from('user_profiles').upsert({
      wallet_address: MOCK_PATIENT.toLowerCase(),
      public_key: "0494488346087b21e8e2c0e8188151591f16f6b0f37628889498260d8a5796d1396a8be69830560a6f8b92b676f456c2f9d667c2957b77e890c2017d7b320d6f46"
    });

    // 2. Insert Records
    console.log('📄 Inserting mock health records...');
    const { error } = await supabase.from('medical_records').insert(sampleRecords);
    
    if (error) throw error;

    console.log('✅ Seed complete! Your dashboard is now alive with data.');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  }
}

seed();
