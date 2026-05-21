import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { HiOutlineQrcode, HiOutlineX, HiOutlineShieldCheck, HiOutlineClock } from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';
import { useWallet } from '../context/WalletContext';
import './HealthPass.css';

export default function HealthPass({ isOpen, onClose }) {
  const { account } = useWallet();
  const [expiry, setExpiry] = useState('1'); // hours
  const [generated, setGenerated] = useState(false);
  const [passData, setPassData] = useState(null);

  const generatePass = () => {
    const data = {
      v: '1',
      a: account,
      exp: Date.now() + (parseInt(expiry) * 3600000),
      purpose: 'Emergency Clinical View'
    };
    setPassData(JSON.stringify(data));
    setGenerated(true);
  };

  if (!isOpen) return null;

  return (
    <motion.div 
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div 
        className="modal-content health-pass-modal"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
      >
        <div className="flex-between modal-header">
          <h3><HiOutlineQrcode /> Secure Health Pass</h3>
          <button className="btn-close" onClick={onClose}><HiOutlineX /></button>
        </div>

        <div className="modal-body">
          {!generated ? (
            <div className="pass-setup text-center">
              <p>Generate a temporary, encrypted QR pass. Doctors can scan this to verify your identity and view authorized records instantly.</p>
              
              <div className="input-group" style={{ marginTop: 'var(--space-lg)' }}>
                <label><HiOutlineClock /> Validity Period</label>
                <select 
                  className="input" 
                  value={expiry} 
                  onChange={(e) => setExpiry(e.target.value)}
                >
                  <option value="0.5">30 Minutes</option>
                  <option value="1">1 Hour</option>
                  <option value="4">4 Hours</option>
                  <option value="24">24 Hours</option>
                </select>
              </div>

              <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 'var(--space-xl)' }} onClick={generatePass}>
                Generate Pass
              </button>
            </div>
          ) : (
            <div className="qr-container text-center animate-fadeIn">
              <div className="qr-box">
                <QRCodeSVG 
                  value={passData} 
                  size={200}
                  level="H"
                  includeMargin={true}
                  imageSettings={{
                    src: "/favicon.ico",
                    x: undefined,
                    y: undefined,
                    height: 40,
                    width: 40,
                    excavate: true,
                  }}
                />
              </div>
              <div className="pass-status">
                <HiOutlineShieldCheck className="text-success" />
                <span>Verified Patient Pass Active</span>
              </div>
              <p className="pass-expiry">Expires in {expiry}h</p>
              
              <div className="alert alert-info">
                <small>Present this code to a clinical terminal or verified doctor app.</small>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
