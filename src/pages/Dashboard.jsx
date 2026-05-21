import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { getPatientRecords, getDoctorRecords, getAllDoctorProfiles } from '../config/supabase';
import LoadingSpinner from '../components/LoadingSpinner';
import { hasVault, initializeVault } from '../utils/vault';
import HealthAnalytics from '../components/HealthAnalytics';
import DoctorDirectory from '../components/DoctorDirectory';
import SmartAssistant from '../components/SmartAssistant';
import SecurityDiagnostics from '../components/SecurityDiagnostics';
import HealthPass from '../components/HealthPass';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineDocumentText,
  HiOutlineShieldCheck,
  HiOutlineUserGroup,
  HiOutlineClipboardList,
  HiOutlinePlusCircle,
  HiOutlineKey,
  HiOutlineBadgeCheck,
  HiOutlineCog,
  HiOutlineLockClosed,
  HiOutlineChartPie,
  HiOutlineHome,
  HiOutlineSparkles,
  HiOutlineQrcode,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import './Dashboard.css';

export default function Dashboard() {
  const { account, isDoctor, isOwner, contract, readContract, hasProfile, doctorProfile } = useWallet();
  const [stats, setStats] = useState({ records: 0, doctors: 0, uploads: 0 });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'analytics' | 'directory' | 'ai'
  const [doctorToVerify, setDoctorToVerify] = useState('');
  const [isVerifyingDoctor, setIsVerifyingDoctor] = useState(false);
  const [vaultActive, setVaultActive] = useState(true);
  const [isActivatingVault, setIsActivatingVault] = useState(false);
  const [isPassOpen, setIsPassOpen] = useState(false);

  const [recentPatients, setRecentPatients] = useState([]);
  const [allRegisteredDoctors, setAllRegisteredDoctors] = useState([]);

  useEffect(() => {
    async function checkVault() {
      if (account) {
        try {
          const active = await hasVault(account);
          setVaultActive(active);
        } catch (err) {
          console.error('Failed to check vault status:', err);
          setVaultActive(false);
        }
      }
    }
    checkVault();
  }, [account]);

  useEffect(() => {
    async function loadDoctorContext() {
      if (isDoctor && account) {
        try {
          // Fetch unique patients this doctor has handled
          const docRecs = await getDoctorRecords(account);
          if (docRecs) {
            const uniquePatients = [...new Set(docRecs.map(r => r.patient_wallet))];
            setRecentPatients(uniquePatients.slice(0, 5)); // Show last 5 unique ones
          }
        } catch (err) {
          console.error('Failed to load doctor context:', err);
          setRecentPatients([]);
        }
      }
    }
    loadDoctorContext();

    async function loadAdminContext() {
      if (isOwner) {
        try {
          const allDocs = await getAllDoctorProfiles();
          setAllRegisteredDoctors(allDocs);
        } catch (err) {
          console.error('Failed to load registered doctors:', err);
        }
      }
    }
    loadAdminContext();
  }, [isDoctor, isOwner, account]);

  const handleActivateVault = async () => {
    setIsActivatingVault(true);
    try {
      await initializeVault(account);
      setVaultActive(true);
      toast.success('Secure vault activated!');
    } catch (err) {
      toast.error('Failed to activate vault');
    } finally {
      setIsActivatingVault(false);
    }
  };

  useEffect(() => {
    async function loadStats() {
      if (!account) return;
      setLoading(true);
      try {
        const [patientRecs, doctorRecs] = await Promise.all([
          getPatientRecords(account).catch(() => []),
          isDoctor ? getDoctorRecords(account).catch(() => []) : Promise.resolve([])
        ]);

        setRecords(patientRecs);
        let doctorCount = 0;
        if (readContract) {
          try {
            const doctors = await readContract.getAuthorizedDoctors(account);
            doctorCount = doctors.length;
          } catch (err) {
            console.warn('Patient not authorized for doctor enumeration', err);
          }
        }

        setStats({
          records: patientRecs.length,
          doctors: doctorCount,
          uploads: doctorRecs.length,
        });
      } catch (err) {
        console.error('Failed to load stats:', err);
        if (err.message?.includes('not found')) {
          toast.error('Database tables not found. Please run the SQL schema initialization.', { duration: 5000 });
        }
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [account, isDoctor, readContract]);

  const handleVerifyDoctor = async () => {
    if (!doctorToVerify || !contract) return;
    setIsVerifyingDoctor(true);
    try {
      const tx = await contract.verifyDoctor(doctorToVerify);
      toast.loading('Verifying doctor on-chain...', { id: 'verify-doc' });
      await tx.wait();
      toast.success('Doctor verified!', { id: 'verify-doc' });
      setDoctorToVerify('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to verify doctor', { id: 'verify-doc' });
    } finally {
      setIsVerifyingDoctor(false);
    }
  };

  if (loading) {
    return (
      <div className="page dashboard-page">
        <div className="container">
          <div className="page-header">
            <div className="skeleton skeleton-title"></div>
            <div className="skeleton skeleton-text" style={{ width: '40%' }}></div>
          </div>
          <div className="grid-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="stat-card skeleton skeleton-card" style={{ height: '120px' }}></div>
            ))}
          </div>
          <div className="dashboard-section" style={{ marginTop: 'var(--space-2xl)' }}>
            <div className="skeleton skeleton-title" style={{ width: '20%' }}></div>
            <div className="grid-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="card skeleton skeleton-card"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page dashboard-page">
      <div className="container">
        <div className="page-header animate-fadeInUp">
          <div className="flex-between align-start">
            <div>
              <h1>
                {isOwner ? '🛡️ Admin' : isDoctor ? '🩺 Doctor' : '👤 Patient'} Dashboard
              </h1>
              <p>
                Welcome back.{' '}
                {isOwner
                  ? 'Manage doctors and oversee the system.'
                  : isDoctor
                  ? 'Upload records and manage patient data.'
                  : 'View your records and manage access.'}
              </p>
            </div>
            
            {/* Tab Navigation */}
            <div className="dashboard-tabs">
              <button 
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <HiOutlineHome /> Overview
              </button>
              <button 
                className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
                onClick={() => setActiveTab('analytics')}
              >
                <HiOutlineChartPie /> Analytics
              </button>
              <button 
                className={`tab-btn ${activeTab === 'directory' ? 'active' : ''}`}
                onClick={() => setActiveTab('directory')}
              >
                <HiOutlineUserGroup /> Directory
              </button>
              <button 
                className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
                onClick={() => setActiveTab('ai')}
              >
                <HiOutlineSparkles /> AI Assistant
              </button>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => setIsPassOpen(true)}
                style={{ marginLeft: 'var(--space-md)' }}
              >
                <HiOutlineQrcode /> Health Pass
              </button>
            </div>
          </div>
        </div>

        <HealthPass isOpen={isPassOpen} onClose={() => setIsPassOpen(false)} />

        {/* Vault Activation Tip */}
        {!vaultActive && (
          <div className="card vault-banner animate-fadeInUp" style={{ 
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1), rgba(59, 130, 246, 0.1))',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            marginBottom: 'var(--space-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-lg)',
            padding: 'var(--space-lg) var(--space-xl)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
              <div className="icon-circle" style={{ background: 'var(--color-cyan)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '50%' }}>
                <HiOutlineLockClosed />
              </div>
              <div>
                <h4 style={{ margin: 0, color: 'var(--color-cyan)' }}>Secure Vault Not Active</h4>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
                  Initialize your encryption vault to allow doctors to share privacy-secured records with you.
                </p>
              </div>
            </div>
            <button 
              className="btn btn-primary" 
              onClick={handleActivateVault}
              disabled={isActivatingVault}
            >
              {isActivatingVault ? 'Initializing...' : 'Activate Vault'}
            </button>
          </div>
        )}

        {/* Doctor: Complete Profile Banner */}
        {isDoctor && !hasProfile && !isOwner && (
          <div className="card onboarding-banner animate-fadeInUp" style={{ 
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(167, 139, 250, 0.1))',
            border: '1px solid rgba(139, 92, 246, 0.3)',
            marginBottom: 'var(--space-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-lg)',
            padding: 'var(--space-lg) var(--space-xl)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
              <div className="icon-circle" style={{ background: 'var(--color-violet)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '50%' }}>
                <HiOutlineBriefcase />
              </div>
              <div>
                <h4 style={{ margin: 0, color: 'var(--color-violet)' }}>Professional Profile Incomplete</h4>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
                  Create your professional profile to appear in the directory and build trust with patients.
                </p>
              </div>
            </div>
            <Link to="/register-doctor" className="btn btn-secondary">
              Complete Profile
            </Link>
          </div>
        )}

        <div className="tab-content" style={{ marginTop: 'var(--space-xl)' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'overview' && (
                <>
                  {/* Stats */}
                  <div className="grid-4 stagger-1">
                    <div className="stat-card">
                      <div className="stat-label">My Records</div>
                      <div className="stat-value">{stats.records}</div>
                      <div className="stat-sub">Total medical records</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">Authorized Doctors</div>
                      <div className="stat-value">{stats.doctors}</div>
                      <div className="stat-sub">With write access</div>
                    </div>
                    {isDoctor && (
                      <div className="stat-card">
                        <div className="stat-label">My Uploads</div>
                        <div className="stat-value">{stats.uploads}</div>
                        <div className="stat-sub">Records uploaded</div>
                      </div>
                    )}
                    <div className="stat-card">
                      <div className="stat-label">Network</div>
                      <div className="stat-value" style={{ fontSize: '1.2rem' }}>Polygon Amoy</div>
                      <div className="stat-sub">Testnet</div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="dashboard-section stagger-2">
                    <h3>Quick Actions</h3>
                    <div className="grid-3">
                      <Link to="/records" className="action-card card">
                        <HiOutlineDocumentText className="action-icon" />
                        <h4>View Records</h4>
                        <p className="card-description">Browse and verify your medical records</p>
                      </Link>

                      <Link to="/access" className="action-card card">
                        <HiOutlineKey className="action-icon" />
                        <h4>Manage Access</h4>
                        <p className="card-description">Grant or revoke doctor permissions</p>
                      </Link>

                      {isDoctor && (
                        <Link to="/upload" className="action-card card">
                          <HiOutlinePlusCircle className="action-icon" />
                          <h4>Upload Record</h4>
                          <p className="card-description">Add a new record for a patient</p>
                        </Link>
                      )}

                      <Link to="/audit" className="action-card card">
                        <HiOutlineClipboardList className="action-icon" />
                        <h4>Audit Log</h4>
                        <p className="card-description">View blockchain event history</p>
                      </Link>
                    </div>
                  </div>

                  {/* Doctor-Specific: My Patients */}
                  {isDoctor && recentPatients.length > 0 && (
                    <div className="dashboard-section stagger-3">
                      <h3>Recent Patients</h3>
                      <div className="card">
                        <div className="recent-patients-list">
                          {recentPatients.map(pAddr => (
                            <div key={pAddr} className="patient-item flex-between">
                              <div className="flex-gap">
                                <div className="avatar-placeholder">{pAddr.slice(2, 4).toUpperCase()}</div>
                                <div>
                                  <div className="wallet-address">{pAddr}</div>
                                  <div className="pt-hint">Recently updated record</div>
                                </div>
                              </div>
                              <Link to={`/upload?patient=${pAddr}`} className="btn btn-ghost btn-sm">
                                <HiOutlinePlusCircle /> New Entry
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Admin Panel */}
                  {isOwner && (
                    <div className="dashboard-section stagger-3">
                      <h3>
                        <HiOutlineCog style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
                        Admin: Systematic Governance
                      </h3>

                      <div className="admin-grid">
                        <div className="card admin-panel">
                          <h4>Quick Action: Verify Address</h4>
                          <p className="card-description" style={{ marginBottom: 'var(--space-md)' }}>
                            Register a new doctor by entering their wallet address manually.
                          </p>
                          <div className="admin-form">
                            <input
                              type="text"
                              className="input input-wallet"
                              placeholder="0x... Doctor Wallet Address"
                              value={doctorToVerify}
                              onChange={(e) => setDoctorToVerify(e.target.value)}
                              id="verify-doctor-input"
                            />
                            <button
                              className="btn btn-success"
                              onClick={handleVerifyDoctor}
                              disabled={!doctorToVerify || isVerifyingDoctor}
                              id="verify-doctor-btn"
                            >
                              <HiOutlineBadgeCheck />
                              {isVerifyingDoctor ? 'Verifying...' : 'Verify Doctor'}
                            </button>
                          </div>
                        </div>

                        <div className="card pending-doctors">
                          <h4>All Registered Professionals ({allRegisteredDoctors.length})</h4>
                          <p className="card-description">Review doctors who have created profiles in Supabase.</p>
                          <div className="pending-list" style={{ marginTop: 'var(--space-md)' }}>
                            {allRegisteredDoctors.map(doc => (
                              <div key={doc.wallet_address} className="pending-item flex-between" style={{ padding: '0.75rem', borderBottom: '1px solid var(--color-border)' }}>
                                <div className="flex-gap">
                                  <img src={doc.avatar_url} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                                  <div>
                                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{doc.name}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{doc.specialty}</div>
                                  </div>
                                </div>
                                <button 
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => {
                                    setDoctorToVerify(doc.wallet_address);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                >
                                  Select
                                </button>
                              </div>
                            ))}
                            {allRegisteredDoctors.length === 0 && (
                              <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-muted)' }}>No doctors registered yet.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Security Diagnostics */}
                  <div className="dashboard-section stagger-4" style={{ marginTop: 'var(--space-3xl)' }}>
                    <SecurityDiagnostics />
                  </div>
                </>
              )}

              {activeTab === 'analytics' && (
                <HealthAnalytics records={records} />
              )}

              {activeTab === 'directory' && (
                <DoctorDirectory />
              )}

              {activeTab === 'ai' && (
                <SmartAssistant records={records} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
