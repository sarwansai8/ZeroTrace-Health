-- SQL Schema for BlockHealth Chain
-- Execute this in your Supabase SQL Editor

-- 1. User Profiles (to store public encryption keys)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    wallet_address TEXT PRIMARY KEY,
    public_key TEXT NOT NULL, -- The hex-encoded public key for encryption
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT wallet_address_lower CHECK (wallet_address = LOWER(wallet_address))
);

-- 2. Medical Records table
CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_wallet TEXT NOT NULL,
    doctor_wallet TEXT NOT NULL,
    file_cid TEXT NOT NULL,
    encrypted_symmetric_key TEXT NOT NULL,
    file_name TEXT NOT NULL,
    diagnosis TEXT,
    vitals_json JSONB, -- Stores structured data like { "bp": "120/80", "bpm": 72, "temp": 98.6 }
    record_type TEXT DEFAULT 'General', -- e.g., Cardiology, Dental, Lab Report
    blockchain_tx_hash TEXT,
    doctor_ephemeral_key TEXT, -- The ephemeral public key used by the doctor for ECDH
    upload_date TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure consistency by using lowercase for wallet addresses
    CONSTRAINT lowercase_patient CHECK (patient_wallet = LOWER(patient_wallet)),
    CONSTRAINT lowercase_doctor CHECK (doctor_wallet = LOWER(doctor_wallet))
);

-- 3. Doctor Profiles Table (Public Directory)
CREATE TABLE IF NOT EXISTS doctor_profiles (
    wallet_address TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    bio TEXT,
    avatar_url TEXT,
    location TEXT,
    verified_status BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT lowercase_wallet CHECK (wallet_address = LOWER(wallet_address))
);

-- 4. Sample Data for Doctor Directory
INSERT INTO doctor_profiles (wallet_address, name, specialty, bio, avatar_url, location, verified_status)
VALUES 
('0x71c7656ec7ab88b098defb751b7401b5f6d8976f', 'Dr. Sarah Connor', 'Cardiology', 'Expert in cardiac health and robotic surgery.', 'https://i.pravatar.cc/150?u=sarah', 'San Francisco, CA', TRUE),
('0x32be343b94f860124dc4fee278fdcbd38c102d88', 'Dr. James Smith', 'Neurology', 'Specializing in neuro-plasticity and brain mapping.', 'https://i.pravatar.cc/150?u=james', 'New York, NY', TRUE),
('0x4e83362442b8d1bec281594cea3050c8eb01311c', 'Dr. Elena Vance', 'Genetics', 'Pioneer in gene sequencing and therapy.', 'https://i.pravatar.cc/150?u=elena', 'Austin, TX', FALSE)
ON CONFLICT (wallet_address) DO NOTHING;

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Patients can view their own records
CREATE POLICY "Patients can view their own records" ON public.medical_records
    FOR SELECT USING (auth.role() = 'anon'); 
    -- Note: In a production app with Supabase Auth, you would use:
    -- USING (auth.uid()::text = patient_wallet)

-- Doctors can view records they uploaded
CREATE POLICY "Doctors can view records they uploaded" ON public.medical_records
    FOR SELECT USING (auth.role() = 'anon');

-- 4. Storage Bucket Setup Instructions
/*
  To set up Storage:
  1. Go to "Storage" in your Supabase Dashboard.
  2. Click "New Bucket" and name it "medical-files".
  3. Set the bucket to "Public" (for demo simplicity, though encryption handles security).
  4. Ensure any bucket policies allow uploads/downloads for "anon" or authenticated roles.
*/

-- (Optional) Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_medical_records_patient ON public.medical_records(patient_wallet);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor ON public.medical_records(doctor_wallet);
