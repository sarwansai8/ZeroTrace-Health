import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { upsertDoctorProfile } from '../config/supabase';
import { HiOutlineUser, HiOutlineTag, HiOutlineLocationMarker, HiOutlineInformationCircle, HiOutlineBriefcase } from 'react-icons/hi';
import toast from 'react-hot-toast';
import './RegisterDoctor.css';

export default function RegisterDoctor() {
  const { account, hasProfile, doctorProfile, refreshProfile } = useWallet();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    specialty: '',
    location: '',
    bio: '',
    avatar_url: ''
  });

  useEffect(() => {
    if (doctorProfile) {
      setFormData({
        name: doctorProfile.name || '',
        specialty: doctorProfile.specialty || '',
        location: doctorProfile.location || '',
        bio: doctorProfile.bio || '',
        avatar_url: doctorProfile.avatar_url || ''
      });
    }
  }, [doctorProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!account) return;

    if (!formData.name || !formData.specialty) {
      toast.error('Please fill in Name and Specialty');
      return;
    }

    setLoading(true);
    try {
      // Use initials if no avatar URL
      const initials = formData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=06b6d4&color=fff&size=128&bold=true`;
      
      await upsertDoctorProfile({
        ...formData,
        wallet_address: account,
        avatar_url: formData.avatar_url || defaultAvatar,
        verified_status: false // Initial status is pending on-chain verification
      });

      await refreshProfile();
      toast.success(hasProfile ? 'Profile updated!' : 'Professional profile created!');
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (!account) {
    return (
      <div className="page register-page">
        <div className="container centered">
          <div className="card">
            <h3>Please Connect Wallet</h3>
            <p>You need to connect your professional wallet to register.</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page register-page">
      <div className="container">
        <div className="register-header animate-fadeInUp">
          <h1>{hasProfile ? '📋 Edit Professional Profile' : '🩺 Medical Professional Registration'}</h1>
          <p>Create your permanent professional identity on BlockHealth Chain.</p>
        </div>

        <div className="register-container grid-2">
          {/* Form Side */}
          <div className="card animate-fadeInUp stagger-1">
            <form onSubmit={handleSubmit} className="register-form">
              <div className="form-section">
                <label><HiOutlineUser /> Full Name</label>
                <input 
                  type="text" 
                  placeholder="Dr. Jane Smith" 
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-section">
                <label><HiOutlineTag /> Specialty</label>
                <input 
                  type="text" 
                  placeholder="Cardiologist, General Practitioner, etc." 
                  className="input"
                  value={formData.specialty}
                  onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  required
                />
              </div>

              <div className="form-section">
                <label><HiOutlineLocationMarker /> Location / Hospital</label>
                <input 
                  type="text" 
                  placeholder="City General Hospital, London" 
                  className="input"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>

              <div className="form-section">
                <label><HiOutlineInformationCircle /> Professional Bio</label>
                <textarea 
                  placeholder="Tell patients and colleagues about your background..." 
                  className="input input-textarea"
                  rows="4"
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                ></textarea>
              </div>

              <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
                {loading ? 'Saving Profile...' : hasProfile ? 'Update Profile' : 'Create Permanent Profile'}
              </button>
            </form>
          </div>

          {/* Info Side */}
          <div className="register-info animate-fadeInUp stagger-2">
            <div className="card info-card">
              <h3><HiOutlineBriefcase /> Why register?</h3>
              <ul className="info-list">
                <li><strong>Permanent Identity:</strong> Your profile is saved in our secure directory even across refreshes.</li>
                <li><strong>Trust & Verification:</strong> Appearing in the directory helps patients identify you before granting access.</li>
                <li><strong>Efficiency:</strong> Patients can find you by name or specialty rather than just a wallet address.</li>
              </ul>
              <div className="admin-status-box">
                <p><strong>Note:</strong> After creating your profile, the system administrator must verify your professional credentials on-chain before you can add medical records.</p>
              </div>
            </div>

            <div className="preview-card-wrap" style={{ marginTop: 'var(--space-xl)' }}>
              <p className="label-sm">Profile Preview</p>
              <div className="doctor-card card preview-card">
                <div className="doctor-header">
                  <div className="avatar-placeholder">{formData.name ? formData.name[0] : 'D'}</div>
                  <div className="doctor-info-basic">
                    <div className="doctor-name">{formData.name || 'Your Name'}</div>
                    <div className="doctor-specialty">{formData.specialty || 'Your Specialty'}</div>
                  </div>
                </div>
                <div className="doctor-meta">
                  <div className="meta-item"><HiOutlineLocationMarker /> {formData.location || 'Your Location'}</div>
                </div>
                <p className="doctor-bio">{formData.bio || 'Your bio will appear here...'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
