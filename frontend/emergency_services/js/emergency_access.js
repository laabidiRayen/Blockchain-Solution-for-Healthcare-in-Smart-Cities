/**
 * Emergency Responder Access System
 * Allows authorized emergency personnel to access critical patient data
 * All access is logged and audited
 */

(function () {
  'use strict';

  const PATHS = {
    addresses: ['/common/addresses.json', '../../common/addresses.json', 'common/addresses.json'],
    emergencyAbi: ['/common/abis/EmergencyAccess.json', '../../common/abis/EmergencyAccess.json', 'common/abis/EmergencyAccess.json']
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

  function keccak256Hash(input) {
    // Hash the input (e.g., phone number) to match Solidity keccak256(abi.encodePacked(_phone))
    // This is the tight packing method used in the contract
    return ethers.utils.keccak256(ethers.utils.toUtf8Bytes(input));
  }

  function displayError(message) {
    const output = $('#output');
    output.textContent = '❌ ' + message;
    output.className = 'output error';
    $('#data-section').classList.remove('show');
  }

  async function displayPatientProfileData(profile, phone) {
    try {
      if (!profile || profile.patient === '0x0000000000000000000000000000000000000000') {
        displayError('No emergency profile found for this patient');
        return;
      }

      // Display blood type (CRITICAL)
      $('#blood-type-display').textContent = profile.bloodType || 'Unknown';

      // Display allergies (CRITICAL)
      if (profile.allergies && profile.allergies.length > 0) {
        $('#allergies-display').innerHTML = profile.allergies
          .map(a => `<div style="padding: 5px 0;">🚫 ${a}</div>`)
          .join('');
      } else {
        $('#allergies-display').textContent = '✓ None documented';
      }

      // Display patient address
      $('#patient-addr-display').textContent = formatAddress(profile.patient);

      // Display emergency contacts
      if (profile.contacts && profile.contacts.length > 0) {
        const contactsHtml = profile.contacts
          .map(c => `
            <div class="contact-item">
              <strong>${c.name}</strong><br/>
              <small>Relationship: ${c.relationship}</small><br/>
              <small>Phone: ${c.phone}</small>
            </div>
          `)
          .join('');
        $('#contacts-display').innerHTML = contactsHtml;
      } else {
        $('#contacts-display').textContent = 'No emergency contacts registered';
      }

      // Display public status
      $('#public-status-display').textContent = profile.isPublic ? '🔓 Public' : '🔒 Private';

      // Try to fetch access logs
      try {
        const patientAddr = profile.patient;
        const logs = await cachedEmergencyContract.getAccessLogs(patientAddr);
        if (logs && logs.length > 0) {
          const logsHtml = logs
            .slice(-10) // Show last 10 accesses
            .reverse()
            .map((log, idx) => `
              <div class="log-entry">
                <strong>Access #${idx + 1}:</strong> ${formatAddress(log.responder)}<br/>
                <small>Timestamp: ${new Date(parseInt(log.timestamp) * 1000).toLocaleString()}</small>
              </div>
            `)
            .join('');
          $('#access-logs-display').innerHTML = '<strong>Recent Access History:</strong><br/>' + logsHtml;
        } else {
          $('#access-logs-display').innerHTML = 'No access history recorded';
        }
      } catch (e) {
        console.log('Could not fetch access logs:', e);
        $('#access-logs-display').innerHTML = 'Access logs unavailable';
      }

      // Show data section and success message
      $('#data-section').classList.add('show');
      displaySuccess('Patient data loaded successfully. All access is logged and audited.');

    } catch (e) {
      displayError('Failed to load patient data: ' + (e.message || String(e)));
      console.error(e);
    }
  }

  function displayInfo(message) {
    const output = $('#output');
    output.textContent = '⏳ ' + message;
    output.className = 'output info';
  }

  function displaySuccess(message) {
    const output = $('#output');
    output.textContent = '✅ ' + message;
    output.className = 'output success';
  }

  function formatAddress(addr) {
    if (!addr) return '-';
    return addr.substring(0, 6) + '...' + addr.substring(addr.length - 4);
  }

  async function displayPatientData(emergencyContract, patientAddress) {
    try {
      displayInfo('Loading patient data...');

      // Get emergency profile
      const profile = await emergencyContract.getEmergencyProfile(patientAddress);

      if (!profile || profile.patient === '0x0000000000000000000000000000000000000000') {
        displayError('No emergency profile found for this patient');
        return;
      }

      // Display blood type (CRITICAL)
      $('#blood-type-display').textContent = profile.bloodType || 'Unknown';

      // Display allergies (CRITICAL)
      if (profile.allergies && profile.allergies.length > 0) {
        $('#allergies-display').innerHTML = profile.allergies
          .map(a => `<div style="padding: 5px 0;">🚫 ${a}</div>`)
          .join('');
      } else {
        $('#allergies-display').textContent = '✓ None documented';
      }

      // Display patient address
      $('#patient-addr-display').textContent = formatAddress(patientAddress);

      // Display emergency contacts
      if (profile.contacts && profile.contacts.length > 0) {
        const contactsHtml = profile.contacts
          .map(c => `
            <div class="contact-item">
              <strong>${c.name}</strong><br/>
              <small>Relationship: ${c.relationship}</small><br/>
              <small>Phone: ${c.phone}</small>
            </div>
          `)
          .join('');
        $('#contacts-display').innerHTML = contactsHtml;
      } else {
        $('#contacts-display').textContent = 'No emergency contacts registered';
      }

      // Display public status
      $('#public-status-display').textContent = profile.isPublic ? '🔓 Public' : '🔒 Private';

      // Fetch and display access logs
      try {
        const logs = await emergencyContract.getAccessLogs(patientAddress);
        if (logs && logs.length > 0) {
          const logsHtml = logs
            .slice(-10) // Show last 10 accesses
            .reverse()
            .map((log, idx) => `
              <div class="log-entry">
                <strong>Access #${idx + 1}:</strong> ${formatAddress(log.responder)}<br/>
                <small>Timestamp: ${new Date(parseInt(log.timestamp) * 1000).toLocaleString()}</small>
              </div>
            `)
            .join('');
          $('#access-logs-display').innerHTML = '<strong>Recent Access History:</strong><br/>' + logsHtml;
        } else {
          $('#access-logs-display').innerHTML = 'No access history recorded';
        }
      } catch (e) {
        console.log('Could not fetch access logs:', e);
        $('#access-logs-display').innerHTML = 'Access logs unavailable';
      }

      // Show data section and success message
      $('#data-section').classList.add('show');
      displaySuccess('Patient data loaded successfully. All access is logged and audited.');

    } catch (e) {
      displayError('Failed to load patient data: ' + (e.message || String(e)));
      console.error(e);
    }
  }

  async function init() {
    const lookupPhoneBtn = $('#lookup-phone-btn');
    const lookupAddressBtn = $('#lookup-address-btn');
    const phoneInput = $('#patient-phone');
    const walletInput = $('#patient-wallet');

    if (!lookupPhoneBtn || !lookupAddressBtn) return console.warn('Required UI elements missing');

    let cachedAddresses = null;
    let cachedEmergencyAbi = null;
    let cachedEmergencyContract = null;

    // Load contract on init
    async function loadContract() {
      try {
        if (cachedEmergencyContract) return;

        const addresses = await loadJSONAny(PATHS.addresses);
        cachedAddresses = addresses;

        const emergencyArt = await loadJSONAny(PATHS.emergencyAbi);
        
        // Extract ABI - handle both array and object formats
        let emergencyAbi = null;
        if (Array.isArray(emergencyArt)) {
          emergencyAbi = emergencyArt;
        } else if (emergencyArt && emergencyArt.abi) {
          emergencyAbi = emergencyArt.abi;
        } else if (emergencyArt && emergencyArt.output && emergencyArt.output.abi) {
          emergencyAbi = emergencyArt.output.abi;
        }
        
        if (!emergencyAbi) {
          throw new Error('Emergency ABI not found in any expected format');
        }
        
        // Ensure it's an array
        if (!Array.isArray(emergencyAbi)) {
          throw new Error('Emergency ABI is not an array: ' + typeof emergencyAbi);
        }
        
        cachedEmergencyAbi = emergencyAbi;
        const rpc = getRpcProvider();
        cachedEmergencyContract = new ethers.Contract(addresses.EmergencyAccess, emergencyAbi, rpc);

        displaySuccess('Connected to emergency system');
      } catch (e) {
        displayError('Failed to initialize: ' + (e.message || String(e)));
        console.error(e);
      }
    }

    // Lookup by phone number
    lookupPhoneBtn.addEventListener('click', async () => {
      lookupPhoneBtn.disabled = true;
      lookupPhoneBtn.textContent = '🔍 Searching...';

      try {
        if (!cachedEmergencyContract) await loadContract();

        const phone = phoneInput.value.trim();
        if (!phone) {
          displayError('Please enter a patient phone number');
          lookupPhoneBtn.disabled = false;
          lookupPhoneBtn.textContent = '🔍 Search by Phone';
          return;
        }

        displayInfo(`Searching for patient with phone: ${phone}...`);

        // Hash the phone number to find patient address
        const phoneHash = keccak256Hash(phone);

        // Call contract to get patient address from mapping
        let patientAddr = await cachedEmergencyContract.phoneToPatient(phoneHash);

        if (patientAddr === '0x0000000000000000000000000000000000000000') {
          displayError('No patient found with this phone number');
          lookupPhoneBtn.disabled = false;
          lookupPhoneBtn.textContent = '🔍 Search by Phone';
          return;
        }

        // Load patient data using view function
        await displayPatientData(cachedEmergencyContract, patientAddr);

      } catch (e) {
        displayError('Error: ' + (e.message || String(e)));
        console.error(e);
      } finally {
        lookupPhoneBtn.disabled = false;
        lookupPhoneBtn.textContent = '🔍 Search by Phone';
      }
    });

    // Lookup by wallet address
    lookupAddressBtn.addEventListener('click', async () => {
      lookupAddressBtn.disabled = true;
      lookupAddressBtn.textContent = '🔍 Searching...';

      try {
        if (!cachedEmergencyContract) await loadContract();

        const addr = walletInput.value.trim();
        if (!addr || !addr.startsWith('0x')) {
          displayError('Please enter a valid wallet address (0x...)');
          lookupAddressBtn.disabled = false;
          lookupAddressBtn.textContent = '🔍 Search by Address';
          return;
        }

        displayInfo(`Searching for patient: ${formatAddress(addr)}...`);

        // Load patient data
        await displayPatientData(cachedEmergencyContract, addr);

      } catch (e) {
        displayError('Error: ' + (e.message || String(e)));
        console.error(e);
      } finally {
        lookupAddressBtn.disabled = false;
        lookupAddressBtn.textContent = '🔍 Search by Address';
      }
    });

    // Enter key support for inputs
    phoneInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') lookupPhoneBtn.click();
    });

    walletInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') lookupAddressBtn.click();
    });

    // Initialize on page load
    window.addEventListener('DOMContentLoaded', async () => {
      displayInfo('Initializing emergency access system...');
      await loadContract();
    });
  }

  window.addEventListener('DOMContentLoaded', init);

})();
