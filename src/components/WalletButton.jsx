import { useWallet } from '../context/WalletContext';
import { truncateAddress } from '../utils/format';
import { HiOutlineStatusOnline, HiOutlineLogout } from 'react-icons/hi';
import './WalletButton.css';

export default function WalletButton() {
  const { account, isConnecting, connectWallet, disconnectWallet, networkOk } = useWallet();

  if (!account) {
    return (
      <button
        className="btn btn-primary wallet-connect-btn"
        onClick={connectWallet}
        disabled={isConnecting}
        id="connect-wallet-btn"
      >
        {isConnecting ? (
          <>
            <span className="spinner-sm" />
            Connecting...
          </>
        ) : (
          <>
            <HiOutlineStatusOnline />
            Connect Wallet
          </>
        )}
      </button>
    );
  }

  return (
    <div className="wallet-connected">
      <div className="wallet-info">
        <span className={`network-dot ${networkOk ? 'online' : 'offline'}`} />
        <span className="wallet-address-display mono">
          {truncateAddress(account)}
        </span>
      </div>
      <button
        className="btn btn-ghost btn-icon disconnect-btn"
        onClick={disconnectWallet}
        title="Disconnect"
        id="disconnect-wallet-btn"
      >
        <HiOutlineLogout />
      </button>
    </div>
  );
}
