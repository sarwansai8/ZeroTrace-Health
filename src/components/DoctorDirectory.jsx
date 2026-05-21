import { useState, useEffect } from 'react';
import { supabase } from '../config/supabase';
import { useWallet } from '../context/WalletContext';
import { HiOutlineSearch, HiOutlineBadgeCheck, HiOutlineLocationMarker, HiOutlineKey, HiOutlineArrowRight } from 'react-icons/hi';
import toast from 'react-hot-toast';
import './DoctorDirectory.css';

export default function DoctorDirectory() {
  const { contract, account } = useWallet();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [authorizingId, setAuthorizingId] = useState(null);

  useEffect(() => {
    async function loadDoctors() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('doctor_profiles')
          .select('*')
          .order('verified_status', { ascending: false });

        if (error) throw error;
        setDoctors(data || []);
      } catch (err) {
        console.error('Failed to load doctors:', err);
        toast.error('Failed to load doctor directory');
      } finally {
        setLoading(false);
      }
    }
    loadDoctors();
  }, []);

  const handleGrantAccess = async (doctor) => {
    if (!contract || !account) return;
    setAuthorizingId(doctor.wallet_address);
    try {
      const tx = await contract.grantAccess(doctor.wallet_address);
      toast.loading(`Granting access to ${doctor.name}...`, { id: 'grant' });
      await tx.wait();
      toast.success(`Access granted! ${doctor.name} can now upload records for you.`, { id: 'grant' });
    } catch (err) {
      console.error('Grant access failed:', err);
      toast.error('Failed to grant access: ' + (err.reason || 'Transaction failed'), { id: 'grant' });
    } finally {
      setAuthorizingId(null);
    }
  };

  const filteredDoctors = doctors.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="directory-view animate-fadeIn">
        <div className="search-bar-container skeleton" style={{ height: '60px', marginBottom: 'var(--space-xl)' }}></div>
        <div className="grid-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="doctor-card card skeleton skeleton-card"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="directory-view animate-fadeIn">
      <div className="search-bar-container card mb-xl">
        <HiOutlineSearch className="search-icon" />
        <input 
          type="text" 
          placeholder="Search by name, specialty, or location..." 
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid-3">
        {filteredDoctors.map((doc) => (
          <div key={doc.wallet_address} className="doctor-card card">
            <div className="doctor-header">
              <img src={doc.avatar_url} alt={doc.name} className="doctor-avatar" />
              <div className="doctor-info-basic">
                <div className="doctor-name">
                  {doc.name} 
                  {doc.verified_status && <HiOutlineBadgeCheck className="verified-badge" />}
                </div>
                <div className="doctor-specialty">{doc.specialty}</div>
              </div>
            </div>

            <div className="doctor-meta">
              <div className="meta-item">
                <HiOutlineLocationMarker /> {doc.location}
              </div>
            </div>

            <p className="doctor-bio">{doc.bio}</p>

            <div className="doctor-actions">
              <button 
                className="btn btn-secondary btn-full"
                onClick={() => handleGrantAccess(doc)}
                disabled={authorizingId === doc.wallet_address}
              >
                <HiOutlineKey />
                {authorizingId === doc.wallet_address ? 'Confirming...' : 'Grant Access'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredDoctors.length === 0 && (
        <div className="empty-state">
          <p>No professionals found matching your search.</p>
        </div>
      )}
    </div>
  );
}
