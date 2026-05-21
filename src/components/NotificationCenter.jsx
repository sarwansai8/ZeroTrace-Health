import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineBell, HiOutlineCheckCircle, HiOutlineExclamationCircle, HiOutlineClock } from 'react-icons/hi';
import { useWallet } from '../context/WalletContext';
import './NotificationCenter.css';

export default function NotificationCenter() {
  const { account, contract } = useWallet();
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'Welcome to BlockHealth',
      message: 'Your decentralized health records are secured by Polygon.',
      type: 'info',
      time: 'Just now',
      read: false
    }
  ]);
  const [isOpen, setIsOpen] = useState(false);

  // In a real app, we'd listen to Contract events here
  // For the demo, we'll simulate some real-time feedback
  useEffect(() => {
    if (!contract || !account) return;

    const handleRecordAdded = (patient, hash, doctor, timestamp) => {
      if (patient.toLowerCase() === account.toLowerCase()) {
        const newNotif = {
          id: Date.now(),
          title: 'New Record Added',
          message: `Doctor ${doctor.slice(0, 6)} uploaded a new medical record.`,
          type: 'success',
          time: 'Now',
          read: false
        };
        setNotifications(prev => [newNotif, ...prev]);
      }
    };

    const handleAccessGranted = (patient, doctor) => {
      if (doctor.toLowerCase() === account.toLowerCase()) {
        const newNotif = {
          id: Date.now(),
          title: 'Access Granted',
          message: `Patient ${patient.slice(0, 8)}... has granted you write access.`,
          type: 'success',
          time: 'Now',
          read: false
        };
        setNotifications(prev => [newNotif, ...prev]);
      }
    };

    const handleAccessRevoked = (patient, doctor) => {
      if (doctor.toLowerCase() === account.toLowerCase()) {
        const newNotif = {
          id: Date.now(),
          title: 'Access Revoked',
          message: `Your write access for Patient ${patient.slice(0, 8)} has been removed.`,
          type: 'info',
          time: 'Now',
          read: false
        };
        setNotifications(prev => [newNotif, ...prev]);
      }
    };

    contract.on('RecordAdded', handleRecordAdded);
    contract.on('AccessGranted', handleAccessGranted);
    contract.on('AccessRevoked', handleAccessRevoked);
    
    return () => {
      contract.off('RecordAdded', handleRecordAdded);
      contract.off('AccessGranted', handleAccessGranted);
      contract.off('AccessRevoked', handleAccessRevoked);
    };
  }, [contract, account]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div className="notification-wrapper" style={{ position: 'relative' }}>
      <button 
        className={`nav-icon-btn ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Notifications"
      >
        <HiOutlineBell />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount}</span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="notification-overlay" onClick={() => setIsOpen(false)} />
            <motion.div 
              className="notification-dropdown card"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <div className="notif-header">
                <h3>Notifications</h3>
                <button className="btn-text" onClick={markAllAsRead}>Mark all read</button>
              </div>

              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">
                    <HiOutlineBell style={{ fontSize: '2rem', opacity: 0.2 }} />
                    <p>All caught up!</p>
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className={`notif-item ${notif.read ? 'read' : 'unread'}`}>
                      <div className={`notif-icon ${notif.type}`}>
                        {notif.type === 'success' ? <HiOutlineCheckCircle /> : 
                         notif.type === 'error' ? <HiOutlineExclamationCircle /> : 
                         <HiOutlineClock />}
                      </div>
                      <div className="notif-content">
                        <h4>{notif.title}</h4>
                        <p>{notif.message}</p>
                        <span className="notif-time">{notif.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="notif-footer">
                <button className="btn btn-ghost btn-sm" style={{ width: '100%' }}>View All History</button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
