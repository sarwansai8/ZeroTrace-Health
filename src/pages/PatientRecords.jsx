import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '../context/WalletContext';
import { downloadEncryptedFile, getPatientRecords } from '../config/supabase';
import { generateFileHash, verifyIntegrity } from '../utils/hash';
import { 
  decryptFile, 
  decryptSymmetricKey, 
  importPublicKey, 
  deriveSharedSecret, 
  deriveKeyFromSharedSecret,
  decryptString
} from '../utils/crypto';
import { getVaultPrivateKey } from '../utils/vault';
import { hexToBuffer } from '../utils/format';
import RecordCard from '../components/RecordCard';
import LoadingSpinner from '../components/LoadingSpinner';
import VerificationBadge from '../components/VerificationBadge';
import toast from 'react-hot-toast';

export default function PatientRecords() {
  const { account, readContract, signForEncryption } = useWallet();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verificationStatuses, setVerificationStatuses] = useState({});
  const [verifyingIds, setVerifyingIds] = useState(new Set());
  const [decryptedDiagnoses, setDecryptedDiagnoses] = useState({});

  const loadRecords = useCallback(async () => {
    if (!account) return;
    setLoading(true);
    try {
      // Get off-chain records from Supabase
      const offChainRecords = await getPatientRecords(account);

      // Get on-chain records if contract available
      let onChainRecords = [];
      if (readContract) {
        try {
          onChainRecords = await readContract.getRecords(account);
        } catch (err) {
          console.warn('Could not fetch on-chain records:', err.message);
        }
      }

      // Merge on-chain hashes with off-chain metadata
      const merged = offChainRecords.map((offChain, i) => {
        const onChain = onChainRecords[i];
        return {
          ...offChain,
          documentHash: onChain ? onChain.documentHash : offChain.blockchain_tx_hash,
          timestamp: onChain ? Number(onChain.timestamp) : new Date(offChain.upload_date).getTime() / 1000,
          doctor: onChain ? onChain.doctor : offChain.doctor_wallet,
        };
      });

      setRecords(merged);
    } catch (err) {
      console.error('Failed to load records:', err);
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [account, readContract]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleVerify = async (record) => {
    const id = record.id || record.documentHash;
    setVerifyingIds(prev => new Set([...prev, id]));

    try {
      // 1. Download encrypted file from Supabase
      toast.loading('Downloading encrypted file...', { id: `verify-${id}` });
      const encryptedBlob = await downloadEncryptedFile('medical-files', record.file_cid);
      const encryptedBuffer = await encryptedBlob.arrayBuffer();

      // 2. Get decryption key from vault and doctor's public key
      toast.loading('Accessing secure vault...', { id: `verify-${id}` });
      const privateKey = await getVaultPrivateKey(account);
      if (!privateKey) {
        throw new Error('Secure vault not found. Please activate it on your dashboard.');
      }
      const doctorPublicKey = await importPublicKey(hexToBuffer(record.doctor_ephemeral_key));

      // 3. Derive shared secret and decrypt symmetric key
      const sharedSecret = await deriveSharedSecret(privateKey, doctorPublicKey);
      const sharedKey = await deriveKeyFromSharedSecret(sharedSecret);
      
      const encKeyBytes = hexToBuffer(record.encrypted_symmetric_key);
      const symmetricKey = await decryptSymmetricKey(encKeyBytes, sharedKey);

      // 4. Extract IV and ciphertext (first 12 bytes are IV)
      const iv = new Uint8Array(encryptedBuffer, 0, 12);
      const ciphertext = encryptedBuffer.slice(12);

      // 5. Decrypt the file
      toast.loading('Decrypting and verifying...', { id: `verify-${id}` });
      const decryptedBuffer = await decryptFile(ciphertext, symmetricKey, iv);

      // 5b. Decrypt clinical metadata (diagnosis)
      if (record.diagnosis && record.diagnosis.includes(':')) {
        const clearDiagnosis = await decryptString(record.diagnosis, symmetricKey);
        setDecryptedDiagnoses(prev => ({
          ...prev,
          [id]: clearDiagnosis,
        }));
      }

      // 6. Hash the decrypted file
      const result = await verifyIntegrity(decryptedBuffer, record.documentHash);

      setVerificationStatuses(prev => ({
        ...prev,
        [id]: result.verified ? 'verified' : 'tampered',
      }));

      if (result.verified) {
        toast.success('✅ Verified! File is untampered.', { id: `verify-${id}` });
      } else {
        toast.error('⚠️ WARNING: File has been altered!', { id: `verify-${id}`, duration: 6000 });
      }
    } catch (err) {
      console.error('Verification failed:', err);
      toast.error('Verification failed: ' + err.message, { id: `verify-${id}` });
    } finally {
      setVerifyingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleDownload = async (record) => {
    try {
      toast.loading('Preparing download...', { id: 'download' });

      const encryptedBlob = await downloadEncryptedFile('medical-files', record.file_cid);
      const encryptedBuffer = await encryptedBlob.arrayBuffer();

      const privateKey = await getVaultPrivateKey(account);
      const doctorPublicKey = await importPublicKey(hexToBuffer(record.doctor_ephemeral_key));
      
      const sharedSecret = await deriveSharedSecret(privateKey, doctorPublicKey);
      const sharedKey = await deriveKeyFromSharedSecret(sharedSecret);

      const encKeyBytes = hexToBuffer(record.encrypted_symmetric_key);
      const symmetricKey = await decryptSymmetricKey(encKeyBytes, sharedKey);

      const iv = new Uint8Array(encryptedBuffer, 0, 12);
      const ciphertext = encryptedBuffer.slice(12);
      const decryptedBuffer = await decryptFile(ciphertext, symmetricKey, iv);

      // Create download link
      const blob = new Blob([decryptedBuffer]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = record.file_name || 'medical-record';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success('File downloaded!', { id: 'download' });
    } catch (err) {
      console.error('Download failed:', err);
      toast.error('Download failed: ' + err.message, { id: 'download' });
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <LoadingSpinner text="Loading records..." />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fadeInUp">
          <h1>📋 Medical Records</h1>
          <p>View, verify, and download your blockchain-secured health records.</p>
        </div>

        {records.length === 0 ? (
          <div className="empty-state animate-fadeIn">
            <div className="empty-icon">📂</div>
            <h3>No Records Found</h3>
            <p>
              Your medical records will appear here once a doctor uploads them.
              Make sure you've granted access to your doctor first.
            </p>
          </div>
        ) : (
          <div className="grid-2">
            {records.map((record, i) => {
              const id = record.id || record.documentHash;
              return (
                <RecordCard
                  key={id}
                  record={record}
                  index={i}
                  onVerify={handleVerify}
                  onDownload={handleDownload}
                  verificationStatus={verificationStatuses[id]}
                  isVerifying={verifyingIds.has(id)}
                  decryptedDiagnosis={decryptedDiagnoses[id]}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
