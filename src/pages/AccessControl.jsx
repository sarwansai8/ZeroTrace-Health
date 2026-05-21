import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '../context/WalletContext';
import AccessTable from '../components/AccessTable';
import LoadingSpinner from '../components/LoadingSpinner';
import { HiOutlinePlusCircle, HiOutlineShieldCheck, HiOutlineExclamationCircle, HiOutlineIdentification } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function AccessControl() {
  const { account, contract, readContract } = useWallet();
  const [doctors, setDoctors] = useState([]);
  const [newDoctor, setNewDoctor] = useState('');
  const [loading, setLoading] = useState(true);
  const [granting, setGranting] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokingAddr, setRevokingAddr] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [currentEmergency, setCurrentEmergency] = useState('');
  const [settingEmergency, setSettingEmergency] = useState(false);

  const loadDoctors = useCallback(async () => {
    if (!account || !readContract) {
      setLoading(false);
      return;
    }
    try {
      const doctorList = await readContract.getAuthorizedDoctors(account);
      setDoctors([...doctorList]);
    } catch (err) {
      console.warn('Could not load doctors:', err.message);
    } finally {
      setLoading(false);
    }
  }, [account, readContract]);

  useEffect(() => {
    loadDoctors();
    async function loadEmergency() {
      if (readContract && account) {
        try {
          const contact = await readContract.emergencyContacts(account);
          if (contact && contact !== '0x0000000000000000000000000000000000000000') {
            setCurrentEmergency(contact);
          }
        } catch (err) { console.warn(err); }
      }
    }
    loadEmergency();
  }, [loadDoctors, readContract, account]);

  const handleGrant = async () => {
    if (!newDoctor || !contract) return;
    if (!/^0x[a-fA-F0-9]{40}$/.test(newDoctor)) {
      toast.error('Invalid Ethereum address');
      return;
    }

    setGranting(true);
    try {
      const tx = await contract.grantAccess(newDoctor);
      toast.loading('Granting access on-chain...', { id: 'grant' });
      await tx.wait();
      toast.success('Access granted!', { id: 'grant' });
      setNewDoctor('');
      await loadDoctors();
    } catch (err) {
      console.error(err);
      if (err.reason?.includes('Already authorized')) {
        toast.error('This doctor already has access', { id: 'grant' });
      } else if (err.code === 'ACTION_REJECTED') {
        toast.error('Transaction rejected', { id: 'grant' });
      } else {
        toast.error('Failed to grant access', { id: 'grant' });
      }
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (addr) => {
    if (!contract) return;
    setRevoking(true);
    setRevokingAddr(addr);
    try {
      const tx = await contract.revokeAccess(addr);
      toast.loading('Revoking access on-chain...', { id: 'revoke' });
      await tx.wait();
      toast.success('Access revoked!', { id: 'revoke' });
      await loadDoctors();
    } catch (err) {
      console.error(err);
      toast.error('Failed to revoke access', { id: 'revoke' });
    } finally {
      setRevoking(false);
      setRevokingAddr('');
    }
  };

  const handleSetEmergency = async () => {
    if (!emergencyContact || !contract) return;
    setSettingEmergency(true);
    try {
      const tx = await contract.setEmergencyContact(emergencyContact);
      toast.loading('Setting emergency contact...', { id: 'emergency' });
      await tx.wait();
      toast.success('Emergency contact saved!', { id: 'emergency' });
      setCurrentEmergency(emergencyContact);
      setEmergencyContact('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to set emergency contact', { id: 'emergency' });
    } finally {
      setSettingEmergency(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <LoadingSpinner text="Loading access control..." />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-header animate-fadeInUp">
          <h1>🔐 Access Control</h1>
          <p>Manage which doctors can add medical records on your behalf. All changes are recorded on-chain.</p>
        </div>

        {/* Grant Access Form */}
        <div className="card animate-fadeInUp stagger-1" style={{ maxWidth: '650px', marginBottom: 'var(--space-2xl)' }}>
          <h3 style={{ marginBottom: 'var(--space-sm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HiOutlinePlusCircle style={{ color: 'var(--color-cyan)' }} />
            Grant Doctor Access
          </h3>
          <p className="card-description" style={{ marginBottom: 'var(--space-lg)' }}>
            Enter a doctor's wallet address to allow them to create medical records for you.
          </p>
          <div className="admin-form">
            <input
              type="text"
              className="input input-wallet"
              placeholder="0x... Doctor Wallet Address"
              value={newDoctor}
              onChange={(e) => setNewDoctor(e.target.value)}
              disabled={granting}
              id="grant-access-input"
            />
            <button
              className="btn btn-success"
              onClick={handleGrant}
              disabled={!newDoctor || granting}
              id="grant-access-btn"
            >
              {granting ? (
                <>
                  <span className="spinner-sm" /> Granting...
                </>
              ) : (
                <>
                  <HiOutlineShieldCheck /> Grant
                </>
              )}
            </button>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="card animate-fadeInUp stagger-2" style={{ maxWidth: '650px', marginBottom: 'var(--space-2xl)', borderLeft: '4px solid var(--color-red)' }}>
          <h3 style={{ marginBottom: 'var(--space-sm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HiOutlineExclamationCircle style={{ color: 'var(--color-red)' }} />
            Emergency Break-Glass Settings
          </h3>
          <p className="card-description" style={{ marginBottom: 'var(--space-lg)' }}>
            Specify a trusted address (family member or secondary wallet) who can bypass access controls in an emergency.
          </p>
          
          {currentEmergency && (
            <div style={{ marginBottom: 'var(--space-md)', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <HiOutlineShieldCheck className="text-success" />
              <span style={{ fontSize: '0.9rem' }}>Current Emergency Proxy: <strong>{currentEmergency}</strong></span>
            </div>
          )}

          <div className="admin-form">
            <input
              type="text"
              className="input input-wallet"
              placeholder="0x... Emergency Contact Address"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              disabled={settingEmergency}
            />
            <button
              className="btn btn-primary"
              onClick={handleSetEmergency}
              disabled={!emergencyContact || settingEmergency}
              style={{ background: 'var(--color-red)' }}
            >
              {settingEmergency ? 'Saving...' : 'Set Emergency'}
            </button>
          </div>
        </div>

        {/* Authorized Doctors */}
        <div className="animate-fadeInUp stagger-2">
          <h3 style={{
            marginBottom: 'var(--space-lg)',
            color: 'var(--color-text-secondary)',
            fontSize: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '0.06em'
          }}>
            Authorized Doctors ({doctors.length})
          </h3>
          <AccessTable
            doctors={doctors}
            onRevoke={handleRevoke}
            isRevoking={revoking}
            revokingAddr={revokingAddr}
          />
        </div>
      </div>
    </div>
  );
}
