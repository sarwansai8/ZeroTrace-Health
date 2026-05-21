import { useState, useEffect } from 'react';
import { HiOutlineShieldCheck, HiOutlineLockClosed, HiOutlineCube, HiOutlineDotsCircleHorizontal, HiOutlineDatabase, HiOutlineXCircle, HiOutlineCheckCircle } from 'react-icons/hi';
import { supabase } from '../config/supabase';
import { ethers } from 'ethers';

export default function SecurityDiagnostics() {
  const [dbStatus, setDbStatus] = useState('checking'); // 'checking' | 'active' | 'error'
  const [chainStatus, setChainStatus] = useState('checking');

  useEffect(() => {
    async function runDiagnostics() {
      // 1. Check Supabase
      try {
        const { error } = await supabase.from('medical_records').select('id').limit(1);
        if (error && error.code === 'PGRST116') { // No rows is fine
          setDbStatus('active');
        } else if (error) {
          setDbStatus('error');
        } else {
          setDbStatus('active');
        }
      } catch {
        setDbStatus('error');
      }

      // 2. Check Blockchain
      try {
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
        await provider.getNetwork();
        setChainStatus('active');
      } catch {
        setChainStatus('error');
      }
    }

    runDiagnostics();
    const interval = setInterval(runDiagnostics, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, []);

  const securityStack = [
    { 
      label: 'File Encryption', 
      value: 'AES-256-GCM', 
      desc: 'Authenticated encryption with 256-bit keys.',
      icon: <HiOutlineLockClosed className="text-cyan" />
    },
    { 
      label: 'Identity / Keys', 
      value: 'ECDH (secp256k1)', 
      desc: 'Safe key exchange between doctor and patient.',
      icon: <HiOutlineKey style={{ color: 'var(--color-violet)' }} />
    },
    { 
      label: 'Database Integrity', 
      value: dbStatus === 'active' ? 'Operational' : dbStatus === 'error' ? 'Tables Missing' : 'Checking...', 
      desc: 'Supabase storage and relational metadata layer.',
      icon: dbStatus === 'active' ? <HiOutlineCheckCircle className="text-success" /> : <HiOutlineXCircle className="text-danger" />,
      status: dbStatus
    },
    { 
      label: 'Blockchain Layer', 
      value: chainStatus === 'active' ? 'Hardhat Node (31337)' : 'Node Offline', 
      desc: 'Local Ethereum node for smart contract state.',
      icon: chainStatus === 'active' ? <HiOutlineCube style={{ color: 'var(--color-cyan)' }} /> : <HiOutlineXCircle className="text-danger" />,
      status: chainStatus
    }
  ];

  return (
    <div className="security-diagnostics animate-fadeIn">
      <div className="card" style={{ background: 'rgba(5, 8, 16, 0.4)', borderColor: 'var(--color-border)' }}>
        <h4 className="mb-md flex-gap">
          <HiOutlineShieldCheck /> System Diagnostics & Security
        </h4>
        <div className="grid-2">
          {securityStack.map((item, i) => (
            <div key={i} className="security-item p-md" style={{ 
              borderLeft: `2px solid ${item.status === 'error' ? 'var(--color-danger)' : 'var(--color-border)'}`, 
              marginBottom: 'var(--space-sm)',
              background: item.status === 'error' ? 'rgba(239, 68, 68, 0.05)' : 'transparent'
            }}>
              <div className="flex-between mb-xs">
                <span className="detail-label" style={{ fontSize: '0.75rem' }}>{item.label}</span>
                {item.icon}
              </div>
              <div className="detail-value" style={{ 
                fontWeight: 700, 
                color: item.status === 'error' ? 'var(--color-danger)' : 'var(--color-text-primary)' 
              }}>{item.value}</div>
              <div className="detail-description" style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
        
        {(dbStatus === 'error' || chainStatus === 'error') && (
          <div className="mt-md p-sm" style={{ background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-danger)', margin: 0 }}>
              <strong>⚠️ Action Required:</strong> {dbStatus === 'error' && 'Run the SQL schema in Supabase. '} {chainStatus === 'error' && 'Start your Hardhat node with `npx hardhat node`.'}
            </p>
          </div>
        )}

        <div className="security-footer mt-md p-sm" style={{ borderTop: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.7rem', color: dbStatus === 'active' && chainStatus === 'active' ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
          <HiOutlineDotsCircleHorizontal className={dbStatus === 'active' && chainStatus === 'active' ? "animate-pulse" : ""} />
          {dbStatus === 'active' && chainStatus === 'active' ? 'Zero-Trust Privacy Protocol Active' : 'Waiting for system connectivity...'}
        </div>
      </div>
    </div>
  );
}

function HiOutlineKey({ style }) {
  return <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" style={style}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3L15.5 7.5z"></path></svg>;
}

