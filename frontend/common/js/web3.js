// Minimal web3/ethers helper placeholder
// In production, include `ethers.min.js` or use a bundler
async function connectProvider() {
  if (window.ethereum) {
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    return provider;
  } else {
    throw new Error('No injected web3 provider');
  }
}
