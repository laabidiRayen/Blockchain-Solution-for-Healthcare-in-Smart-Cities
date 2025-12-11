/**
 * Pharmacy - Verify Prescription
 * Pharmacists can verify prescriptions and mark them as dispensed
 */

(function () {
  'use strict';

  const PATHS = {
    addresses: ['/common/addresses.json', '../common/addresses.json', 'common/addresses.json'],
    prescriptionAbi: ['/common/abis/Prescription.json', '../common/abis/Prescription.json', 'common/abis/Prescription.json'],
    identityAbi: ['/common/abis/IdentityRegistry.json', '../common/abis/IdentityRegistry.json', 'common/abis/IdentityRegistry.json']
  };

  const RPC_URL = 'http://127.0.0.1:8545';

  function $(sel) { return document.querySelector(sel); }

  async function loadJSON(path) {
    const r = await fetch(path);
    if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${path}`);
    return r.json();
  }

  async function loadJSONAny(candidates) {
    let lastErr = null;
    for (const p of candidates) {
      try { return await loadJSON(p); } catch (e) { lastErr = e; }
    }
    throw lastErr;
  }

  function getRpcProvider() {
    return new ethers.providers.JsonRpcProvider(RPC_URL);
  }

  function getWeb3Provider() {
    return (window.ethereum) ? new ethers.providers.Web3Provider(window.ethereum) : null;
  }

  async function getConnectedAccount(web3Provider) {
    if (!web3Provider) return null;
    try {
      const list = await web3Provider.listAccounts();
      return (list && list[0]) ? list[0] : null;
    } catch (e) { return null; }
  }

  function fmtTimestamp(bn) {
    try { return new Date(bn.toNumber() * 1000).toLocaleString(); } catch (e) { return String(bn); }
  }

  function fmtAddr(addr) {
    return addr ? addr.substring(0, 6) + '...' + addr.substring(addr.length - 4) : 'Unknown';
  }

  async function displayPrescription(rxId, rxContract, identityContract) {
    const output = $('#output');
    output.textContent = 'Loading prescription details...';
    output.className = 'info';

    try {
      // Get prescription data
      const rx = await rxContract.prescriptions(rxId);
      
      if (!rx || !rx.id || rx.id.toString() === '0') {
        output.textContent = '❌ Prescription not found. Please check the ID.';
        output.className = 'error';
        return;
      }

      // Get prescriber identity info
      let prescriberName = 'Unknown Doctor';
      try {
        const prescriberIdentity = await identityContract.getIdentity(rx.prescriber);
        if (prescriberIdentity && prescriberIdentity.exists) {
          prescriberName = prescriberIdentity.name;
        }
      } catch (e) {
        console.error('Error fetching prescriber identity:', e);
      }

      const timestamp = fmtTimestamp(rx.timestamp);
      const statusBadge = rx.dispensed 
        ? '<span class="status-badge status-dispensed">✓ DISPENSED</span>'
        : '<span class="status-badge status-pending">⏳ PENDING</span>';

      output.innerHTML = `
        <div class="rx-details">
          <h3>Prescription Details</h3>
          
          <div class="detail-row">
            <span class="detail-label">Prescription ID:</span>
            <span class="detail-value">${rx.id.toString()}</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Status:</span>
            <span class="detail-value">${statusBadge}</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Patient Address:</span>
            <span class="detail-value">${fmtAddr(rx.patient)}</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Prescriber:</span>
            <span class="detail-value">${prescriberName}</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Medication:</span>
            <span class="detail-value"><strong>${rx.medication}</strong></span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Dosage:</span>
            <span class="detail-value"><strong>${rx.dosage}</strong></span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Prescribed Date:</span>
            <span class="detail-value">${timestamp}</span>
          </div>
        </div>
      `;

      // Add dispense button if not already dispensed
      if (!rx.dispensed) {
        const dispenseBtn = document.createElement('button');
        dispenseBtn.textContent = '✓ Mark as Dispensed';
        dispenseBtn.className = 'dispense';
        dispenseBtn.style.marginTop = '20px';
        dispenseBtn.onclick = async () => {
          await markAsDispensed(rxId, rxContract, dispenseBtn);
        };
        output.appendChild(dispenseBtn);
      }

      output.className = 'success';

    } catch (e) {
      console.error('Error loading prescription:', e);
      output.textContent = '❌ Error loading prescription: ' + (e.message || String(e));
      output.className = 'error';
    }
  }

  async function markAsDispensed(rxId, rxContract, btn) {
    const output = $('#output');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    try {
      // Get signer for transaction
      const web3Provider = getWeb3Provider();
      if (!web3Provider) {
        throw new Error('MetaMask not connected. Please connect your wallet.');
      }

      const signer = web3Provider.getSigner();
      const rxContractWithSigner = rxContract.connect(signer);

      console.log('Sending markDispensed transaction for RX ID:', rxId);

      // Send transaction to mark as dispensed
      const tx = await rxContractWithSigner.markDispensed(rxId);
      
      output.textContent = 'Transaction pending: ' + tx.hash;
      output.className = 'info';

      // Wait for confirmation
      const receipt = await tx.wait();
      
      console.log('Transaction confirmed:', receipt.transactionHash);
      output.innerHTML = `
        <div style="color: #28a745; font-weight: 600;">
          ✅ Prescription successfully marked as dispensed!<br/>
          <small>Transaction: ${receipt.transactionHash}</small><br/>
          <br/>
          <button onclick="location.reload()">Load Another Prescription</button>
        </div>
      `;
      output.className = 'success';

    } catch (e) {
      console.error('Error marking as dispensed:', e);
      output.textContent = '❌ Error: ' + (e.message || String(e));
      output.className = 'error';
      btn.disabled = false;
      btn.textContent = '✓ Mark as Dispensed';
    }
  }

  async function init() {
    const verifyBtn = $('#verify-btn');
    const rxIdInput = $('#rx-id-input');
    const output = $('#output');

    if (!verifyBtn || !output) return console.warn('Required UI elements missing');

    verifyBtn.addEventListener('click', async () => {
      const rxId = rxIdInput.value.trim();
      
      if (!rxId) {
        output.textContent = '❌ Please enter a prescription ID';
        output.className = 'error';
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying...';

      try {
        // Load contracts and ABIs
        const addresses = await loadJSONAny(PATHS.addresses);
        let prescriptionArtifact = await loadJSONAny(PATHS.prescriptionAbi);
        let identityArtifact = await loadJSONAny(PATHS.identityAbi);
        
        const prescriptionAbi = Array.isArray(prescriptionArtifact) ? prescriptionArtifact : prescriptionArtifact.abi;
        const identityAbi = Array.isArray(identityArtifact) ? identityArtifact : identityArtifact.abi;
        
        if (!prescriptionAbi || !identityAbi) throw new Error('ABI not found');

        const rpc = getRpcProvider();
        const rxContract = new ethers.Contract(addresses.Prescription, prescriptionAbi, rpc);
        const identityContract = new ethers.Contract(addresses.IdentityRegistry, identityAbi, rpc);

        // Display prescription
        await displayPrescription(rxId, rxContract, identityContract);

      } catch (err) {
        output.textContent = '❌ Error: ' + (err.message || String(err));
        output.className = 'error';
        console.error(err);
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Verify';
      }
    });

    // Allow Enter key to verify
    rxIdInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') verifyBtn.click();
    });
  }

  window.addEventListener('DOMContentLoaded', init);

})();
