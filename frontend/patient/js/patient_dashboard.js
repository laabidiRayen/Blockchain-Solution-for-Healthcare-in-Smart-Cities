/**
 * Patient Dashboard - Read-Only Access
 * Patients can only view their medical records
 * Creating and updating records is restricted to doctors and medical staff
 */

(function () {
  'use strict';

  const PATHS = {
    addresses: ['/common/addresses.json', '../common/addresses.json', 'common/addresses.json'],
    ehrAbi: ['/common/abis/EHR.json', '../common/abis/EHR.json', 'common/abis/EHR.json']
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

  async function renderRecordsList(container, ehrRpc, ids) {
    container.textContent = '';
    if (!ids || ids.length === 0) {
      container.textContent = 'No records found.';
      return;
    }

    const ul = document.createElement('ul');
    ul.style.listStyle = 'none';
    ul.style.padding = '0';

    for (const item of ids) {
      const li = document.createElement('li');
      li.style.marginBottom = '15px';
      li.style.padding = '12px';
      li.style.background = '#f9f9f9';
      li.style.borderRadius = '6px';
      li.style.borderLeft = '3px solid #667eea';

      let idStr = null;
      try {
        if (ethers.BigNumber && ethers.BigNumber.isBigNumber && ethers.BigNumber.isBigNumber(item)) {
          idStr = item.toString();
        } else if (typeof item === 'string' && /^\d+$/.test(item)) {
          idStr = item;
        }
      } catch (e) { }

      if (idStr) {
        try {
          const rec = await ehrRpc.records(idStr);
          
          // Parse patient data from data field
          let patientName = 'N/A';
          let diagnosis = 'N/A';
          let doctor = rec.author;
          let prescription = 'N/A';

          try {
            const parsed = JSON.parse(rec.data);
            if (parsed) {
              patientName = parsed.name || 'N/A';
              // Show only LAST diagnosis (latest entry in diagnosis array)
              if (Array.isArray(parsed.diagnosis) && parsed.diagnosis.length > 0) {
                diagnosis = parsed.diagnosis[parsed.diagnosis.length - 1];
              } else if (typeof parsed.diagnosis === 'string') {
                diagnosis = parsed.diagnosis;
              }
              prescription = parsed.prescription || 'No prescription';
            }
          } catch (e) { 
            console.error('Error parsing record data:', e);
          }

          const timestamp = fmtTimestamp(rec.timestamp);
          li.innerHTML = `
            <strong>📋 Your Medical Record</strong><br/><br/>
            <strong>Doctor:</strong> ${doctor}<br/>
            <strong>Last Diagnosis:</strong> ${diagnosis}<br/>
            <strong>Prescription:</strong> ${prescription}<br/>
            <strong>Last Updated:</strong> ${timestamp}
          `;

        } catch (e) {
          li.textContent = `Record #${idStr} (could not load details: ${e.message || e})`;
        }
      } else {
        li.textContent = (typeof item === 'object') ? JSON.stringify(item) : String(item);
      }
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  async function init() {
    const loadBtn = $('#load-records');
    const output = $('#records-output');
    const addressInput = $('#address-input');

    if (!loadBtn || !output) return console.warn('Required UI elements missing');

    loadBtn.addEventListener('click', async () => {
      loadBtn.disabled = true;
      loadBtn.textContent = 'Loading...';
      output.textContent = '';
      output.className = '';

      try {
        // Load addresses and ABI
        const addresses = await loadJSONAny(PATHS.addresses);
        let ehrArtifact = await loadJSONAny(PATHS.ehrAbi);
        const ehrAbi = Array.isArray(ehrArtifact) ? ehrArtifact : (ehrArtifact.abi || ehrArtifact.output?.abi);
        if (!ehrAbi) throw new Error('EHR ABI not found');

        const rpc = getRpcProvider();
        const rpcEhr = new ethers.Contract(addresses.EHR, ehrAbi, rpc);

        // Find connected account
        const web3 = getWeb3Provider();
        let connected = null;
        try {
          connected = await getConnectedAccount(web3);
        } catch (e) { /* ignore */ }

        // Determine target address to load
        // Priority: address input > connected account
        const target = (addressInput && addressInput.value) ? addressInput.value : connected;
        if (!target) {
          output.textContent = '❌ No address provided. Please enter your wallet address or connect MetaMask.';
          output.className = 'error';
          return;
        }

        output.textContent = 'Loading records...';
        output.className = 'info';

        // Fetch patient records
        let ids;
        try {
          ids = await rpcEhr.getPatientRecords(target);
        } catch (e) {
          console.error('getPatientRecords error:', e);
          throw new Error('Failed to load records: ' + (e.message || String(e)));
        }

        output.textContent = '';
        output.className = '';

        if (!ids || ids.length === 0) {
          output.textContent = '✓ No records found yet. Medical staff will create records for you.';
          output.className = 'info';
        } else {
          await renderRecordsList(output, rpcEhr, ids);
        }

      } catch (err) {
        output.textContent = '❌ Error: ' + (err.message || String(err));
        output.className = 'error';
        console.error(err);
      } finally {
        loadBtn.disabled = false;
        loadBtn.textContent = 'Load Records';
      }
    });
  }

  window.addEventListener('DOMContentLoaded', init);

})();
