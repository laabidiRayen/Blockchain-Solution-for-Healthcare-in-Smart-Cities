// Hospital Admin Dashboard - Identity Registration
const ethers = window.ethers;
const addresses = window.contractAddresses || {};

const IDENTITY_REGISTRY_ADDRESS = addresses.identityRegistry || '0x0B306BF915C4d645ff596e518fAf3F9669b97016';

const IDENTITY_REGISTRY_ABI = [
    "function registerIdentity(address _user, string memory _name, string memory _role) external",
    "function identities(address) external view returns (address, address, string memory, uint256)",
    "function owner() external view returns (address)"
];

let provider, signer, contract;

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await initializeEthers();
        document.getElementById('register-btn').addEventListener('click', registerIdentity);
    } catch (error) {
        console.error('Initialization error:', error);
        updateOutput('Error initializing: ' + error.message, 'error');
    }
});

async function initializeEthers() {
    if (typeof window.ethereum === 'undefined') {
        throw new Error('MetaMask not installed');
    }
    
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    provider = new ethers.providers.Web3Provider(window.ethereum);
    signer = provider.getSigner();
    contract = new ethers.Contract(IDENTITY_REGISTRY_ADDRESS, IDENTITY_REGISTRY_ABI, signer);
    
    updateOutput('Connected to MetaMask ✓', 'info');
}

async function registerIdentity() {
    try {
        const address = document.getElementById('admin-address').value.trim();
        const name = document.getElementById('admin-name').value.trim();
        const role = document.getElementById('admin-role').value.trim();

        if (!address || !role) {
            updateOutput('Please fill in all required fields', 'error');
            return;
        }

        if (!ethers.utils.isAddress(address)) {
            updateOutput('Invalid wallet address', 'error');
            return;
        }

        updateOutput(`Registering ${name || 'User'} as ${role}...`, 'info');
        
        const tx = await contract.registerIdentity(address, name || '', role);
        updateOutput(`Transaction sent: ${tx.hash}\nWaiting for confirmation...`, 'info');
        
        const receipt = await tx.wait();
        updateOutput(`✓ ${name || 'User'} registered as ${role}\nTx: ${receipt.transactionHash}`, 'success');
        
        // Clear form
        document.getElementById('admin-address').value = '';
        document.getElementById('admin-name').value = '';
        document.getElementById('admin-role').value = '';
    } catch (error) {
        console.error('Registration error:', error);
        updateOutput('Error: ' + (error.reason || error.message), 'error');
    }
}

function updateOutput(message, type = 'info') {
    const output = document.getElementById('output');
    output.textContent = message;
    output.className = type;
}