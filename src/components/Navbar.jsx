import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { useTheme } from '../context/ThemeContext';
import WalletButton from './WalletButton';
import NotificationCenter from './NotificationCenter';
import { HiOutlineShieldCheck, HiOutlineMenu, HiOutlineX, HiOutlineSun, HiOutlineMoon } from 'react-icons/hi';
import './Navbar.css';

export default function Navbar() {
  const { account, isDoctor, isOwner } = useWallet();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard', show: !!account },
    { path: '/records', label: 'Records', show: !!account },
    { path: '/upload', label: 'Upload', show: !!account && isDoctor },
    { path: '/access', label: 'Access Control', show: !!account },
    { path: '/audit', label: 'Audit Log', show: !!account },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-brand" onClick={() => setMobileOpen(false)}>
          <div className="brand-icon">
            <HiOutlineShieldCheck />
          </div>
          <span className="brand-text">
            Block<span className="brand-accent">Health</span>
          </span>
        </Link>

        {account && (
          <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
            {navLinks
              .filter(l => l.show)
              .map(link => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
          </div>
        )}

        <div className="navbar-actions">
          <button 
            className="btn btn-icon theme-toggle-btn" 
            onClick={toggleTheme}
            aria-label="Toggle theme"
            style={{ marginRight: 'var(--space-sm)' }}
          >
            {theme === 'dark' ? <HiOutlineSun /> : <HiOutlineMoon />}
          </button>
          
          {account && <NotificationCenter />}
          
          {account && (
            <div className="role-badges hide-mobile" style={{ marginLeft: 'var(--space-sm)' }}>
              {isOwner && <span className="badge badge-owner">Admin</span>}
              {isDoctor && <span className="badge badge-doctor">Doctor</span>}
              {!isDoctor && !isOwner && <span className="badge badge-patient">Patient</span>}
            </div>
          )}
          <WalletButton />
          {account && (
            <button
              className="btn btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <HiOutlineX /> : <HiOutlineMenu />}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
