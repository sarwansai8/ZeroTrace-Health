import { truncateAddress, formatDate } from '../utils/format';
import VerificationBadge from './VerificationBadge';
import { HiOutlineDownload, HiOutlineShieldCheck, HiOutlineExternalLink, HiOutlineDocumentDownload, HiOutlineTerminal, HiOutlineLockClosed } from 'react-icons/hi';
import { getTxUrl } from '../config/networks';
import { exportToPDF, exportToFHIR } from '../utils/export';

/**
 * Card displaying a single medical record with verification controls
 */
export default function RecordCard({
  record,
  onVerify,
  onDownload,
  verificationStatus,
  isVerifying,
  decryptedDiagnosis,
  index,
}) {
  const {
    documentHash,
    timestamp,
    doctor,
    file_name,
    diagnosis,
    blockchain_tx_hash,
  } = record;

  return (
    <div
      className={`card record-card animate-fadeInUp stagger-${Math.min(index + 1, 6)}`}
      style={{ animationDelay: `${(index || 0) * 0.08}s` }}
    >
      <div className="record-card-header">
        <div>
          <h4 className="record-title">{file_name || `Record #${(index || 0) + 1}`}</h4>
          <p className="record-date">{formatDate(timestamp)}</p>
        </div>
        <VerificationBadge
          status={isVerifying ? 'pending' : verificationStatus || 'unchecked'}
          size="sm"
        />
      </div>

      <div className="record-details">
        <div className="record-detail-row">
          <span className="detail-label">Doctor</span>
          <span className="wallet-address">{truncateAddress(doctor)}</span>
        </div>
        <div className="record-detail-row">
          <span className="detail-label">Hash</span>
          <span className="wallet-address" style={{ fontSize: '0.72rem' }}>
            {documentHash ? truncateAddress(documentHash, 8) : 'N/A'}
          </span>
        </div>
        {(decryptedDiagnosis || diagnosis) && (
          <div className="record-detail-row">
            <span className="detail-label">Diagnosis</span>
            <span className="detail-value">
              {decryptedDiagnosis ? (
                decryptedDiagnosis
              ) : diagnosis && diagnosis.includes(':') ? (
                <span className="locked-metadata" title="Click 'Verify' to decrypt notes">
                  <HiOutlineLockClosed style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
                  Encrypted Clinical Notes
                </span>
              ) : (
                diagnosis
              )}
            </span>
          </div>
        )}
      </div>

      <div className="record-actions">
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onVerify && onVerify(record)}
          disabled={isVerifying}
        >
          <HiOutlineShieldCheck />
          {isVerifying ? 'Verifying...' : 'Verify'}
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onDownload && onDownload(record)}
          disabled={isVerifying}
          title="Download encrypted file"
        >
          <HiOutlineDownload />
          Download
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => exportToPDF(record)}
          title="Export to Clinical PDF"
        >
          <HiOutlineDocumentDownload />
          PDF
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => exportToFHIR(record)}
          title="Export to FHIR JSON"
        >
          <HiOutlineTerminal />
          FHIR
        </button>
        {blockchain_tx_hash && (
          <a
            href={getTxUrl(blockchain_tx_hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
            title="View Transaction"
          >
            <HiOutlineExternalLink />
            Tx
          </a>
        )}
      </div>
    </div>
  );
}
