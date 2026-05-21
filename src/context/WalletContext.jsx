import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { deriveKeyFromSignature } from '../utils/crypto';
import { switchToNetwork, isOnCorrectNetwork } from '../config/networks';
import { getReadContract, getWriteContract, CONTRACT_ADDRESS } from '../config/contract';
import { getDoctorProfile } from '../config/supabase';
import toast from 'react-hot-toast';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [readContract, setReadContract] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDoctor, setIsDoctor] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [networkOk, setNetworkOk] = useState(false);
  const [isVerified, setIsVerified] = useState(() => {
    // Check if session was already verified in this tab
    return sessionStorage.getItem('bh_verified') === 'true';
  });
  const [metadataKey, setMetadataKey] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  
  // Check roles when account or contract changes
  const checkRoles = useCallback(async (address, readC) => {
    if (!readC || !address || !provider) return;
    try {
      const code = await provider.getCode(readC.target);
      if (code === '0x' || code === '0x0') return;

      const [doctorStatus, ownerAddr, profile] = await Promise.all([
        readC.isDoctorVerified(address),
        readC.owner(),
        getDoctorProfile(address)
      ]);
      setIsDoctor(doctorStatus);
      setIsOwner(ownerAddr.toLowerCase() === address.toLowerCase());
      setDoctorProfile(profile);
    } catch (err) {
      console.warn('Could not check roles:', err.message);
    }
  }, [provider]); // provider is stable enough once set

  // 1. Initialize stable provider and listeners
  useEffect(() => {
    if (!window.ethereum) return;

    const browserProvider = new ethers.BrowserProvider(window.ethereum);
    setProvider(browserProvider);

    // Initial check
    window.ethereum.request({ method: 'eth_accounts' }).then(async (accounts) => {
      if (accounts.length > 0) {
        const addr = accounts[0];
        setAccount(addr);
        const s = await browserProvider.getSigner();
        setSigner(s);
        if (CONTRACT_ADDRESS) {
          setReadContract(getReadContract(browserProvider));
          setContract(getWriteContract(s));
        }
      }
    });

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        setAccount(null);
        setSigner(null);
        setContract(null);
        setReadContract(null);
        setIsDoctor(false);
        setIsOwner(false);
        setDoctorProfile(null);
      } else {
        const addr = accounts[0];
        setAccount(addr);
        const s = await browserProvider.getSigner();
        setSigner(s);
        if (CONTRACT_ADDRESS) {
          setReadContract(getReadContract(browserProvider));
          setContract(getWriteContract(s));
        }
      }
    };

    const handleChainChanged = () => window.location.reload();
    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, []); // Run ONCE on mount

  // 2. React to account/contract changes to check roles
  useEffect(() => {
    if (account && readContract) {
      checkRoles(account, readContract);
    }
  }, [account, readContract, checkRoles]);

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast.error('Please install MetaMask to use BlockHealth Chain');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    setIsConnecting(true);
    try {
      const isCorrectNetwork = await isOnCorrectNetwork();
      if (!isCorrectNetwork) {
        await switchToNetwork();
      }
      setNetworkOk(true);

      // Request accounts
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(browserProvider);
      await browserProvider.send('eth_requestAccounts', []);
      const s = await browserProvider.getSigner();
      const addr = await s.getAddress();

      setSigner(s);
      setAccount(addr);

      if (CONTRACT_ADDRESS) {
        const rc = getReadContract(browserProvider);
        const wc = getWriteContract(s);
        setReadContract(rc);
        setContract(wc);
        await checkRoles(addr, rc);
      }

      toast.success('Wallet connected!');
    } catch (err) {
      console.error('Connection failed:', err);
      if (err.code === 4001) {
        toast.error('Connection rejected by user');
      } else {
        toast.error('Failed to connect wallet');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  /**
   * Cryptographic Challenge (SIWE)
   */
  const signInWithEthereum = async () => {
    if (!account || !signer) throw new Error('Wallet not connected');
    
    try {
      const timestamp = new Date().toISOString();
      const nonce = Math.floor(Math.random() * 1000000);
      const message = `BlockHealth Chain — Secure Login\n\nBy signing this, you prove ownership of this wallet and derive your clinical data encryption key.\n\nTime: ${timestamp}\nNonce: ${nonce}`;
      
      const signature = await signer.signMessage(message);
      
      // In a centralized app, we'd send this signature to the backend.
      // Here, we use it to derive the Metadata Key for Zero-Knowledge access.
      const mKey = await deriveKeyFromSignature(signature);
      
      setMetadataKey(mKey);
      setIsVerified(true);
      sessionStorage.setItem('bh_verified', 'true');
      sessionStorage.setItem('bh_last_address', account.toLowerCase());
      
      toast.success('Identity Verified!', { icon: '🛡️' });
      return true;
    } catch (err) {
      console.error('Sign-in failed:', err);
      toast.error('Identity verification failed');
      return false;
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setSigner(null);
    setContract(null);
    setReadContract(null);
    setIsDoctor(false);
    setIsOwner(false);
    toast('Wallet disconnected', { icon: '👋' });
  };

  /**
   * Sign a deterministic message to derive encryption key
   */
  const signForEncryption = async () => {
    if (!signer) throw new Error('Wallet not connected');
    const message = 'BlockHealth Chain — Authorize encryption key derivation.\n\nThis signature is used to derive your personal encryption key. It does not authorize any transaction.';
    return await signer.signMessage(message);
  };

  const value = {
    account,
    provider,
    signer,
    contract,
    readContract,
    isConnecting,
    isDoctor,
    isOwner,
    doctorProfile,
    hasProfile: !!doctorProfile,
    networkOk,
    isVerified,
    metadataKey,
    connectWallet,
    disconnectWallet,
    signInWithEthereum,
    signForEncryption,
    refreshProfile: async () => {
      if (account) {
        const profile = await getDoctorProfile(account);
        setDoctorProfile(profile);
      }
    }
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}

export default WalletContext;
