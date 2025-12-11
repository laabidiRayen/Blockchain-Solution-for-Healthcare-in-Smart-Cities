/**
 * Pharmacy Dashboard - View Patient Prescriptions
 * Pharmacists can see all prescriptions for a patient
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

  function fmtTimestamp(bn) {
    try { return new Date(bn.toNumber() * 1000).toLocaleString(); } catch (e) { return String(bn); }
  }

  function fmtAddr(addr) {
    return addr ? addr.substring(0, 6) + '...' + addr.substring(addr.length - 4) : 'Unknown';
  }

  async function loadPatientPrescriptions(patientAddr, rxContract, identityContract) {
    const output = $('#output');
    output.textContent = 'Loading prescriptions...';
    output.className = 'info';

    try {
      console.log('Fetching prescriptions for patient:', patientAddr);
      
      // Get prescription IDs for patient
      let prescriptionIds = [];
      let index = 0;
      
      // Try to fetch prescription IDs until we get an error (index out of bounds)
      while (true) {
        try {
          const id = await rxContract.patientPrescriptions(patientAddr, index);
          prescriptionIds.push(id);
          index++;
        } catch (e) {
          break; // No more prescriptions
        }
      }

      console.log('Found prescription IDs:', prescriptionIds);

      if (prescriptionIds.length === 0) {
        output.textContent = '✓ No prescriptions found for this patient.';
        output.className = 'info';
        return;
      }

      // Render prescriptions list
      output.textContent = '';
      output.className = '';

      const ul = document.createElement('ul');
      ul.className = 'rx-list';

      for (const rxId of prescriptionIds) {
        try {
          const rx = await rxContract.prescriptions(rxId.toString());
          
          // Get prescriber info
          let prescriberName = 'Unknown';
          try {
            const identity = await identityContract.getIdentity(rx.prescriber);
            if (identity && identity.exists) {
              prescriberName = identity.name;
            }
          } catch (e) {
            console.error('Error fetching prescriber identity:', e);
          }

          const li = document.createElement('li');
          li.className = `rx-item ${rx.dispensed ? 'dispensed' : ''}`;

          const statusBadge = rx.dispensed 
            ? '<span class="status-badge status-dispensed">✓ DISPENSED</span>'
            : '<span class="status-badge status-pending">⏳ PENDING</span>';

          li.innerHTML = `
            <div class="rx-header">
              <span class="rx-id">RX #${rx.id.toString()}</span>
              ${statusBadge}
            </div>
            <div class="rx-details">
              <div><strong>Medication:</strong> ${rx.medication}</div>
              <div><strong>Dosage:</strong> ${rx.dosage}</div>
              <div><strong>Prescribed by:</strong> ${prescriberName}</div>
              <div><strong>Date:</strong> ${fmtTimestamp(rx.timestamp)}</div>
            </div>
          `;

          // Add link to verify prescription
          if (!rx.dispensed) {
            const verifyLink = document.createElement('a');
            verifyLink.href = './verify_prescription.html';
            verifyLink.textContent = 'Verify & Dispense';
            verifyLink.style.marginTop = '10px';
            verifyLink.style.display = 'inline-block';
            verifyLink.style.padding = '8px 12px';
            verifyLink.style.background = '#28a745';
            verifyLink.style.color = 'white';
            verifyLink.style.borderRadius = '4px';
            verifyLink.style.textDecoration = 'none';
            verifyLink.style.fontSize = '12px';
            verifyLink.style.fontWeight = '600';
            verifyLink.title = `Verify prescription ${rx.id.toString()}`;
            
            const noteDiv = document.createElement('div');
            noteDiv.style.marginTop = '10px';
            noteDiv.appendChild(verifyLink);
            li.appendChild(noteDiv);
          }

          ul.appendChild(li);

        } catch (e) {
          console.error('Error loading prescription', rxId.toString(), ':', e);
          const li = document.createElement('li');
          li.className = 'rx-item';
          li.textContent = `Error loading RX #${rxId.toString()}: ${e.message}`;
          ul.appendChild(li);
        }
      }

      output.appendChild(ul);
      output.className = 'success';

    } catch (e) {
      console.error('Error loading prescriptions:', e);
      output.textContent = '❌ Error: ' + (e.message || String(e));
      output.className = 'error';
    }
  }

  async function init() {
    const loadBtn = $('#load-btn');
    const patientAddrInput = $('#patient-addr');
    const output = $('#output');

    if (!loadBtn || !output) return console.warn('Required UI elements missing');

    loadBtn.addEventListener('click', async () => {
      const patientAddr = patientAddrInput.value.trim();
      
      if (!patientAddr) {
        output.textContent = '❌ Please enter a patient address';
        output.className = 'error';
        return;
      }

      loadBtn.disabled = true;
      loadBtn.textContent = 'Loading...';

      try {
        // Validate address format
        if (!ethers.utils.isAddress(patientAddr)) {
          throw new Error('Invalid Ethereum address format');
        }

        // Load contracts
        const addresses = await loadJSONAny(PATHS.addresses);
        let prescriptionArtifact = await loadJSONAny(PATHS.prescriptionAbi);
        let identityArtifact = await loadJSONAny(PATHS.identityAbi);
        
        const prescriptionAbi = Array.isArray(prescriptionArtifact) ? prescriptionArtifact : prescriptionArtifact.abi;
        const identityAbi = Array.isArray(identityArtifact) ? identityArtifact : identityArtifact.abi;
        
        if (!prescriptionAbi || !identityAbi) throw new Error('ABI not found');

        const rpc = getRpcProvider();
        const rxContract = new ethers.Contract(addresses.Prescription, prescriptionAbi, rpc);
        const identityContract = new ethers.Contract(addresses.IdentityRegistry, identityAbi, rpc);

        // Load prescriptions
        await loadPatientPrescriptions(patientAddr, rxContract, identityContract);

      } catch (err) {
        output.textContent = '❌ Error: ' + (err.message || String(err));
        output.className = 'error';
        console.error(err);
      } finally {
        loadBtn.disabled = false;
        loadBtn.textContent = 'Load Prescriptions';
      }
    });

    // Allow Enter key
    patientAddrInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') loadBtn.click();
    });
  }

  window.addEventListener('DOMContentLoaded', init);

})();
