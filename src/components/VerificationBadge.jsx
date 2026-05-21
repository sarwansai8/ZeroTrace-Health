import { HiOutlineShieldCheck, HiOutlineExclamation, HiOutlineClock } from 'react-icons/hi';
import './VerificationBadge.css';

/**
 * Verification badge component
 * @param {Object} props
 * @param {'verified' | 'tampered' | 'pending' | 'unchecked'} props.status
 * @param {string} [props.size='md'] - 'sm' | 'md' | 'lg'
 */
export default function VerificationBadge({ status = 'unchecked', size = 'md' }) {
  const config = {
    verified: {
      icon: <HiOutlineShieldCheck />,
      label: 'Verified by Blockchain',
      sublabel: 'Untampered',
      className: 'verification-verified',
    },
    tampered: {
      icon: <HiOutlineExclamation />,
      label: 'WARNING: Tampered',
      sublabel: 'File has been altered',
      className: 'verification-tampered',
    },
    pending: {
      icon: <HiOutlineClock />,
      label: 'Verifying...',
      sublabel: 'Checking integrity',
      className: 'verification-pending',
    },
    unchecked: {
      icon: <HiOutlineShieldCheck />,
      label: 'Not Verified',
      sublabel: 'Click to verify',
      className: 'verification-unchecked',
    },
  };

  const { icon, label, sublabel, className } = config[status] || config.unchecked;

  return (
    <div className={`verification-badge ${className} verification-${size}`}>
      <div className="verification-icon">{icon}</div>
      <div className="verification-text">
        <span className="verification-label">{label}</span>
        {size !== 'sm' && <span className="verification-sublabel">{sublabel}</span>}
      </div>
    </div>
  );
}
