import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import {
  HiOutlineShieldCheck,
  HiOutlineLockClosed,
  HiOutlineFingerPrint,
  HiOutlineDocumentSearch,
  HiOutlineArrowRight,
  HiOutlineCube,
  HiOutlineBriefcase,
} from 'react-icons/hi';
import './Landing.css';

export default function Landing() {
  const { 
    connectWallet, 
    signInWithEthereum, 
    account, 
    isVerified, 
    isConnecting
  } = useWallet();
  const navigate = useNavigate();

  const handleGetStarted = async () => {
    try {
      if (!account) {
        await connectWallet();
        return;
      }

      if (!isVerified) {
        const success = await signInWithEthereum();
        if (success) {
          navigate('/dashboard');
        }
        return;
      }

      navigate('/dashboard');
    } catch (err) {
      console.error('Landing CTA error:', err);
    }
  };

  const features = [
    {
      icon: <HiOutlineShieldCheck />,
      title: 'Tamper-Proof Records',
      description: 'Every medical record is hashed and stored on the Polygon blockchain. Any alteration is instantly detected.',
      gradient: 'linear-gradient(135deg, #06b6d4, #0891b2)',
    },
    {
      icon: <HiOutlineLockClosed />,
      title: 'End-to-End Encryption',
      description: 'Files are encrypted in your browser using AES-256-GCM before upload. Not even the server can read your data.',
      gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
    },
    {
      icon: <HiOutlineFingerPrint />,
      title: 'Self-Sovereign Identity',
      description: 'Your Ethereum wallet is your identity. No passwords, no email — full ownership of your medical history.',
      gradient: 'linear-gradient(135deg, #10b981, #059669)',
    },
    {
      icon: <HiOutlineDocumentSearch />,
      title: 'Blockchain Verification',
      description: 'Verify any record\'s integrity in real-time by comparing file hashes against immutable blockchain data.',
      gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
    },
  ];

  const steps = [
    { step: '01', title: 'Connect Wallet', desc: 'Link your MetaMask wallet to establish your decentralized identity.' },
    { step: '02', title: 'Authorize Access', desc: 'As a patient, grant specific doctors permission to add records.' },
    { step: '03', title: 'Upload & Encrypt', desc: 'Doctors upload files — encrypted client-side, hashed on-chain.' },
    { step: '04', title: 'Verify Anytime', desc: 'Compare current file hash with blockchain to detect tampering.' },
  ];

  return (
    <div className="landing-page">
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      <section className="hero">
        <div className="container">
          <div className="hero-content animate-fadeInUp">
            <div className="hero-badge animate-fadeIn stagger-1">
              <HiOutlineCube />
              <span>Powered by Polygon Blockchain</span>
            </div>
            <h1 className="hero-title animate-fadeInUp stagger-2">
              Healthcare Records
              <br />
              <span className="hero-gradient">Secured by Blockchain</span>
            </h1>
            <p className="hero-subtitle animate-fadeInUp stagger-3">
              A decentralized application where patient records are hashed on-chain for immutability,
              encrypted off-chain for privacy, and verified in real-time for trust.
            </p>
            <div className="hero-actions animate-fadeInUp stagger-4">
              <button
                className="btn btn-primary btn-lg"
                onClick={handleGetStarted}
                disabled={isConnecting}
                id="hero-cta-btn"
              >
                {isConnecting ? 'Connecting...' : account ? 'Go to Dashboard' : 'Connect Wallet'}
                <HiOutlineArrowRight />
              </button>
              <button
                className="btn btn-outline btn-lg"
                onClick={() => navigate('/register-doctor')}
                id="doc-register-cta"
              >
                <HiOutlineBriefcase />
                Professional Registration
              </button>
              <a
                href="https://amoy.polygonscan.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-lg"
              >
                <HiOutlineCube />
                View on Polygonscan
              </a>
            </div>
          </div>

          <div className="hero-visual animate-fadeIn stagger-5">
            <div className="chain-visual">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className={`chain-block chain-block-${i}`}>
                  <div className="block-inner">
                    <span className="block-hash">#{String(i).padStart(4, '0')}</span>
                  </div>
                </div>
              ))}
              <div className="chain-line" />
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container">
          <div className="section-header animate-fadeInUp">
            <h2>Zero-Trust Healthcare Security</h2>
            <p>Every layer of the stack is designed for maximum privacy and integrity verification.</p>
          </div>
          <div className="grid-4">
            {features.map((f, i) => (
              <div key={i} className={`card feature-card animate-fadeInUp stagger-${i + 1}`}>
                <div className="card-icon" style={{ background: f.gradient }}>
                  {f.icon}
                </div>
                <h4 className="card-title">{f.title}</h4>
                <p className="card-description">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section">
        <div className="container">
          <div className="section-header animate-fadeInUp">
            <h2>How It Works</h2>
            <p>From wallet connection to tamper detection — in four simple steps.</p>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={i} className={`step-card animate-fadeInUp stagger-${i + 1}`}>
                <span className="step-number">{s.step}</span>
                <h4>{s.title}</h4>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="tech-section">
        <div className="container">
          <div className="section-header animate-fadeInUp">
            <h2>Zero-Budget Tech Stack</h2>
            <p>Enterprise-grade security, zero infrastructure cost.</p>
          </div>
          <div className="grid-3">
            {[
              { name: 'Polygon Amoy', desc: 'Free testnet transactions', icon: '⛓️' },
              { name: 'Supabase', desc: 'Free-tier encrypted storage', icon: '🗄️' },
              { name: 'MetaMask', desc: 'Decentralized wallet auth', icon: '🦊' },
              { name: 'AES-256-GCM', desc: 'Browser-native encryption', icon: '🔐' },
              { name: 'React + Vite', desc: 'Lightning-fast frontend', icon: '⚡' },
              { name: 'Solidity', desc: 'Smart contract RBAC', icon: '📝' },
            ].map((t, i) => (
              <div key={i} className={`card animate-fadeInUp stagger-${i + 1}`} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>{t.icon}</div>
                <h4 className="card-title">{t.name}</h4>
                <p className="card-description" style={{ margin: '0 auto' }}>{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="brand-icon">
                <HiOutlineCube />
              </div>
              <span className="brand-name">BlockHealth<span className="brand-accent">Chain</span></span>
            </div>
            <div className="footer-links">
              <div className="link-group">
                <h5>Platform</h5>
                <a href="#">Security</a>
                <a href="#">Audit Logs</a>
                <a href="#">Network Status</a>
              </div>
              <div className="link-group">
                <h5>Resources</h5>
                <a href="#">Documentation</a>
                <a href="#">API Reference</a>
                <a href="#">Support</a>
              </div>
              <div className="link-group">
                <h5>Company</h5>
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Service</a>
                <a href="#">Trust Center</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2024 BlockHealth Chain Enterprise. All rights reserved.</p>
            <div className="social-links">
              <span>Secure Layer: Polygon Amoy</span>
              <div className="status-indicator">
                <span className="status-dot"></span>
                Mainnet Bridge Ready
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
