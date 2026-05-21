import './LoadingSpinner.css';

export default function LoadingSpinner({ size = 'md', text = '' }) {
  return (
    <div className={`loading-spinner loading-${size}`}>
      <div className="spinner-container">
        <div className="spinner-ring" />
        <div className="spinner-ring spinner-ring-2" />
        <div className="spinner-core" />
      </div>
      {text && <p className="spinner-text">{text}</p>}
    </div>
  );
}
