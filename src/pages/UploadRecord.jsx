import { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import { getUserProfile, uploadEncryptedFile, insertRecordMetadata } from '../config/supabase';
import { generateFileHash } from '../utils/hash';
import {
  generateEncryptionKey,
  encryptFile,
  encryptSymmetricKey,
  deriveKeyFromSignature,
  exportKey,
  importPublicKey,
  deriveSharedSecret,
  generateAsymmetricKeyPair,
  exportPublicKey,
  deriveKeyFromSharedSecret,
  encryptString,
} from '../utils/crypto';
import { bufferToHex, hexToBuffer } from '../utils/format';
import { getTxUrl } from '../config/networks';
import FileUploader from '../components/FileUploader';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  HiOutlineCloudUpload,
  HiOutlineCheckCircle,
  HiOutlineExternalLink,
  HiOutlineShieldExclamation,
  HiOutlineCube,
} from 'react-icons/hi';
import { uploadToIPFS } from '../utils/ipfs';
import toast from 'react-hot-toast';
import './UploadRecord.css';

export default function UploadRecord() {
  const { account, contract, signer, isDoctor, metadataKey, isVerified, signInWithEthereum } = useWallet();
  const [patientAddr, setPatientAddr] = useState('');
  const [file, setFile] = useState(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [txHash, setTxHash] = useState('');
  const [ipfsCID, setIpfsCID] = useState('');
  const [success, setSuccess] = useState(false);

  const handleUpload = async () => {
    if (!file || !patientAddr || !contract || !signer) {
      toast.error('Please fill all required fields');
      return;
    }

    setUploading(true);
    setProgress(0);
    setSuccess(false);
    setTxHash('');

    // Ensure session is verified (metadataKey is required for diagnosis encryption)
    if (!isVerified || !metadataKey) {
      toast.error('Identity verification required for secure metadata');
      const verified = await signInWithEthereum();
      if (!verified) {
        setUploading(false);
        return;
      }
    }

    try {
      // Step 1: Generate file hash (of original plaintext)
      setProgressText('Hashing original file...');
      setProgress(10);
      const fileBuffer = await file.arrayBuffer();
      const documentHash = await generateFileHash(fileBuffer);

      // Step 2: Generate encryption key
      setProgressText('Generating encryption key...');
      setProgress(20);
      const symmetricKey = await generateEncryptionKey();

      // Step 3: Encrypt file
      setProgressText('Encrypting file in browser...');
      setProgress(35);
      const { ciphertext, iv } = await encryptFile(fileBuffer, symmetricKey);

      // Step 4: Pack IV + ciphertext for storage
      const encryptedBlob = new Blob([iv, new Uint8Array(ciphertext)]);

      // Step 5: Secure encryption key for patient using ECDH
      setProgressText('Securing encryption key for patient...');
      setProgress(45);
      
      // 5.1 Fetch patient's public key
      const patientProfile = await getUserProfile(patientAddr);
      if (!patientProfile || !patientProfile.public_key) {
        throw new Error('Patient has not activated their secure vault. They must log in and activate it first.');
      }
      const patientPublicKey = await importPublicKey(hexToBuffer(patientProfile.public_key));

      // 5.2 Generate doctor's ephemeral key pair for this upload
      const doctorKeyPair = await generateAsymmetricKeyPair();
      const doctorPublicKeyHex = bufferToHex(await exportPublicKey(doctorKeyPair.publicKey));

      // 5.3 Derive shared secret and wrap the symmetric key
      const sharedSecret = await deriveSharedSecret(doctorKeyPair.privateKey, patientPublicKey);
      const sharedKey = await deriveKeyFromSharedSecret(sharedSecret);
      const encryptedKeyBytes = await encryptSymmetricKey(symmetricKey, sharedKey);
      const encryptedKeyHex = bufferToHex(encryptedKeyBytes);

      // Step 6: Upload to IPFS (and Supabase secondary)
      setProgressText(`Uploading to IPFS (Chunked Support)...`);
      setProgress(60);
      const ipfsResult = await uploadToIPFS(fileBuffer, file.name, (p) => {
        setProgress(60 + (p * 0.25)); // Scale IPFS progress to 60-85 range
      });
      setIpfsCID(ipfsResult.cid);

      const filePath = `${patientAddr.toLowerCase()}/${Date.now()}_${file.name}`;
      await uploadEncryptedFile('medical-files', filePath, encryptedBlob);

      // Step 7: Submit hash to blockchain
      setProgressText('Submitting hash to blockchain...');
      setProgress(85);
      const tx = await contract.addRecord(patientAddr, documentHash);
      const receipt = await tx.wait();
      setTxHash(receipt.hash);

      // Step 8: Save to Supabase with metadata (Encrypt sensitive text with symmetric key)
      setProgressText('Finalizing encrypted metadata...');
      const encryptedDiagnosis = diagnosis ? await encryptString(diagnosis, symmetricKey) : null;

      await insertRecordMetadata({
        patient_wallet: patientAddr.toLowerCase(),
        doctor_wallet: account.toLowerCase(),
        file_cid: filePath,
        encrypted_symmetric_key: encryptedKeyHex,
        doctor_ephemeral_key: doctorPublicKeyHex,
        file_name: file.name,
        diagnosis: encryptedDiagnosis,
        blockchain_tx_hash: receipt.hash,
      });

      setProgress(100);
      setProgressText('Complete!');
      setSuccess(true);
      toast.success('Record uploaded and verified on-chain!', { id: 'upload' });

    } catch (err) {
      console.error('Upload failed:', err);
      if (err.reason) {
        toast.error(`Contract error: ${err.reason}`, { id: 'upload' });
      } else if (err.code === 'ACTION_REJECTED') {
        toast.error('Transaction rejected by user', { id: 'upload' });
      } else {
        toast.error('Upload failed: ' + err.message, { id: 'upload' });
      }
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPatientAddr('');
    setDiagnosis('');
    setProgress(0);
    setTxHash('');
    setSuccess(false);
    setProgressText('');
  };

  if (!isDoctor) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon">🔒</div>
            <h3>Doctor Access Required</h3>
            <p>Only verified doctors can upload medical records. Contact the admin to get verified.</p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="page">
        <div className="container">
          <div className="upload-success animate-fadeInUp">
            <div className="success-icon">
              <HiOutlineCheckCircle />
            </div>
            <h2>Record Uploaded Successfully!</h2>
            <p>The medical record has been encrypted, stored, and verified on the blockchain.</p>

            <div className="success-details card">
              <div className="record-detail-row">
                <span className="detail-label">Patient</span>
                <span className="wallet-address">{patientAddr}</span>
              </div>
              <div className="record-detail-row">
                <span className="detail-label">File</span>
                <span className="detail-value">{file?.name}</span>
              </div>
              <div className="record-detail-row">
                <span className="detail-label">IPFS CID</span>
                <span className="wallet-address" style={{ color: 'var(--color-cyan)', fontSize: '0.8rem' }}>
                   <HiOutlineCube style={{ marginRight: '0.3rem' }} />
                   {ipfsCID.slice(0, 12)}...{ipfsCID.slice(-8)}
                </span>
              </div>
              <div className="record-detail-row">
                <span className="detail-label">Tx Hash</span>
                <a
                  href={getTxUrl(txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wallet-address"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  {txHash.slice(0, 18)}...
                  <HiOutlineExternalLink style={{ fontSize: '0.9em' }} />
                </a>
              </div>
            </div>

            <button className="btn btn-primary btn-lg" onClick={resetForm}>
              Upload Another Record
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fadeInUp">
          <h1>📤 Upload Medical Record</h1>
          <p>Encrypt and upload a patient record. The file hash will be stored on-chain for tamper detection.</p>
        </div>

        <div className="upload-form card animate-fadeInUp stagger-1" style={{ maxWidth: '700px' }}>
          {/* Patient Address */}
          <div className="input-group">
            <label htmlFor="patient-address">Patient Wallet Address *</label>
            <input
              type="text"
              className="input input-wallet"
              id="patient-address"
              placeholder="0x... Patient's MetaMask address"
              value={patientAddr}
              onChange={(e) => setPatientAddr(e.target.value)}
              disabled={uploading}
            />
          </div>

          {/* File Upload */}
          <div className="input-group">
            <label>Medical File *</label>
            <FileUploader
              file={file}
              onFileSelect={setFile}
              onFileClear={() => setFile(null)}
              disabled={uploading}
            />
          </div>

          {/* Diagnosis */}
          <div className="input-group">
            <label htmlFor="diagnosis">Diagnosis Notes (Optional)</label>
            <textarea
              className="input"
              id="diagnosis"
              placeholder="Brief diagnosis or notes about this record..."
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              disabled={uploading}
            />
          </div>

          {/* Progress */}
          {uploading && (
            <div className="upload-progress animate-fadeIn">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="progress-text">{progressText}</p>
            </div>
          )}

          {/* Submit */}
          <button
            className="btn btn-primary btn-lg"
            onClick={handleUpload}
            disabled={uploading || !file || !patientAddr}
            id="upload-record-btn"
            style={{ width: '100%' }}
          >
            {uploading ? (
              <>
                <span className="spinner-sm" /> Processing...
              </>
            ) : (
              <>
                <HiOutlineCloudUpload /> Encrypt & Upload Record
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
