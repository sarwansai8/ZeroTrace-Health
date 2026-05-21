import { truncateAddress, formatDate, timeAgo } from '../utils/format';
import { getTxUrl } from '../config/networks';
import { HiOutlineDocumentAdd, HiOutlineLockOpen, HiOutlineLockClosed, HiOutlineBadgeCheck, HiOutlineExternalLink } from 'react-icons/hi';

const EVENT_CONFIG = {
  RecordAdded: {
    icon: <HiOutlineDocumentAdd />,
    label: 'Record Added',
    className: '',
    color: 'var(--color-cyan)',
  },
  AccessGranted: {
    icon: <HiOutlineLockOpen />,
    label: 'Access Granted',
    className: 'event-access',
    color: 'var(--color-violet)',
  },
  AccessRevoked: {
    icon: <HiOutlineLockClosed />,
    label: 'Access Revoked',
    className: 'event-revoke',
    color: 'var(--color-danger)',
  },
  DoctorVerified: {
    icon: <HiOutlineBadgeCheck />,
    label: 'Doctor Verified',
    className: 'event-access',
    color: 'var(--color-success)',
  },
};

/**
 * Vertical timeline component for blockchain audit events
 */
export default function AuditTimeline({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📜</div>
        <h3>No Events Yet</h3>
        <p>Blockchain events will appear here as records and access changes are made.</p>
      </div>
    );
  }

  return (
    <div className="timeline">
      {events.map((event, i) => {
        const config = EVENT_CONFIG[event.eventName] || EVENT_CONFIG.RecordAdded;
        return (
          <div
            key={`${event.transactionHash}-${i}`}
            className={`timeline-item ${config.className} animate-fadeInUp`}
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="timeline-content">
              <div className="timeline-date">
                {event.timestamp ? formatDate(event.timestamp) : timeAgo(Date.now())}
              </div>
              <div className="timeline-title" style={{ color: config.color }}>
                <span style={{ marginRight: '0.5rem', verticalAlign: 'middle' }}>{config.icon}</span>
                {config.label}
              </div>
              {event.patient && (
                <div className="timeline-detail">
                  Patient: {truncateAddress(event.patient, 6)}
                </div>
              )}
              {event.doctor && (
                <div className="timeline-detail">
                  Doctor: {truncateAddress(event.doctor, 6)}
                </div>
              )}
              {event.documentHash && (
                <div className="timeline-detail">
                  Hash: {truncateAddress(event.documentHash, 8)}
                </div>
              )}
              {event.transactionHash && (
                <a
                  href={getTxUrl(event.transactionHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: '0.5rem', padding: '0.2rem 0.5rem' }}
                >
                  <HiOutlineExternalLink /> View on Polygonscan
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
