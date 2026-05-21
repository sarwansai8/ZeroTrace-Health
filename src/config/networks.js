export const HARDHAT_LOCAL = {
  chainId: '0x7A69', // 31337 in hex
  chainIdDecimal: 31337,
  chainName: 'Hardhat Localhost',
  nativeCurrency: {
    name: 'ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['http://127.0.0.1:8545/'],
  blockExplorerUrls: ['http://127.0.0.1:8545/'],
};

/**
 * Switch MetaMask to the appropriate network (fallback to local if Amoy is not strictly required)
 */
export async function switchToNetwork() {
  if (!window.ethereum) throw new Error('MetaMask not found');

  const targetNetwork = HARDHAT_LOCAL;

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: targetNetwork.chainId }],
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: targetNetwork.chainId,
          chainName: targetNetwork.chainName,
          nativeCurrency: targetNetwork.nativeCurrency,
          rpcUrls: targetNetwork.rpcUrls,
          blockExplorerUrls: targetNetwork.blockExplorerUrls,
        }],
      });
    } else {
      throw switchError;
    }
  }
}

/**
 * Check if currently connected to correct network
 */
export async function isOnCorrectNetwork() {
  if (!window.ethereum) return false;
  const chainId = await window.ethereum.request({ method: 'eth_chainId' });
  return chainId === HARDHAT_LOCAL.chainId.toLowerCase() || chainId === HARDHAT_LOCAL.chainId;
}

export function getTxUrl(txHash) {
  return `http://127.0.0.1:8545/tx/${txHash}`;
}

export function getAddressUrl(address) {
  return `http://127.0.0.1:8545/address/${address}`;
}
