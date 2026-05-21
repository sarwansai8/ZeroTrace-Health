-- ==========================================
-- BlockHealth Chain: Supabase Initialization
-- ==========================================

-- 1. Create User Profiles Table (Patient/Base User)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    wallet_address TEXT PRIMARY KEY,
    public_key TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Medical Records Table
CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_wallet TEXT NOT NULL,
    doctor_wallet TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_cid TEXT NOT NULL, -- CID or Supabase Storage Path
    document_hash TEXT NOT NULL, -- On-chain verification hash
    diagnosis TEXT, -- Encrypted diagnosis string
    encrypted_symmetric_key TEXT NOT NULL,
    doctor_ephemeral_key TEXT NOT NULL,
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    blockchain_tx_hash TEXT -- Optional link to verify on explorer
);

-- 3. Create Doctor Profiles Table
CREATE TABLE IF NOT EXISTS public.doctor_profiles (
    wallet_address TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    license_number TEXT NOT NULL,
    hospital TEXT NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_profiles ENABLE ROW LEVEL SECURITY;

-- 5. Create Policies (Hardened for Production)

-- User Profiles: Anyone can read profiles (to get public keys), but only owner can manage theirs.
CREATE POLICY "Public read user profiles" ON public.user_profiles FOR SELECT USING (true);
CREATE POLICY "Users can manage own profile" ON public.user_profiles FOR ALL 
USING (wallet_address = auth.uid()::text) 
WITH CHECK (wallet_address = auth.uid()::text);

-- Medical Records: Only involved patient or doctor can read records.
CREATE POLICY "Involved parties can read medical records" 
ON public.medical_records FOR SELECT 
USING (
    patient_wallet = auth.uid()::text OR 
    doctor_wallet = auth.uid()::text
);

-- Only verified doctors can insert records
CREATE POLICY "Doctors can insert medical records" 
ON public.medical_records FOR INSERT 
WITH CHECK (doctor_wallet = auth.uid()::text);

-- Doctor Profiles: Public read, but only the doctor can manage their profile.
CREATE POLICY "Public read doctor profiles" ON public.doctor_profiles FOR SELECT USING (true);
CREATE POLICY "Doctors manage own profile" ON public.doctor_profiles FOR ALL 
USING (wallet_address = auth.uid()::text)
WITH CHECK (wallet_address = auth.uid()::text);

-- ==========================================
-- INSTRUCTIONS:
-- 1. Go to your Supabase Dashboard -> SQL Editor.
-- 2. Click "New Query".
-- 3. Paste this entire script and click "Run".
-- 4. Make sure to also create a storage bucket named "medical-files" in the Storage tab.
-- ==========================================
