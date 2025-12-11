/**
 * Patient Emergency Profile Management
 * Patients can set up their emergency medical information and contacts
 */

(function () {
  'use strict';

  const PATHS = {
    addresses: ['/common/addresses.json', '../common/addresses.json', 'common/addresses.json'],
    emergencyAbi: ['/common/abis/EmergencyAccess.json', '../common/abis/EmergencyAccess.json', 'common/abis/EmergencyAccess.json']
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

  function generateQRCode(data) {
    const qrCodeDiv = $('#qr-code');
    qrCodeDiv.innerHTML = '';

    const canvas = document.createElement('canvas');
    qrCodeDiv.appendChild(canvas);

    const qr = new QRious({
      element: canvas,
      size: 300,
      value: data
    });

    return canvas;
  }

  async function loadEmergencyProfile(emergencyContract, patientAddr) {
    try {
      const profile = await emergencyContract.getEmergencyProfile(patientAddr);
      
      if (profile && profile.patient && profile.patient !== '0x0000000000000000000000000000000000000000') {
        // Load existing data
        $('#phone').value = ''; // Phone is hashed, can't retrieve
        $('#blood-type').value = profile.bloodType || '';
        $('#allergies').value = profile.allergies ? profile.allergies.join(', ') : '';
        $('#is-public').checked = profile.isPublic || false;

        // Display contacts
        displayContacts(profile.contacts);

        // Generate QR code with wallet address
        generateQRCode(patientAddr);

        return profile;
      }
    } catch (e) {
      console.log('No existing emergency profile found');
    }
    return null;
  }

  function displayContacts(contacts) {
    const contactsList = $('#contacts-list');
    contactsList.innerHTML = '';

    if (!contacts || contacts.length === 0) {
      contactsList.innerHTML = '<p style="color: #999;">No emergency contacts added yet</p>';
      return;
    }

    for (const contact of contacts) {
      const item = document.createElement('div');
      item.className = 'contact-item';
      item.innerHTML = `
        <div class="contact-info">
          <strong>${contact.name}</strong>
          <small>Relationship: ${contact.relationship}</small><br/>
          <small>Phone: ${contact.phone}</small>
        </div>
      `;
      contactsList.appendChild(item);
    }
  }

  async function init() {
    const saveProfileBtn = $('#save-profile-btn');
    const addContactBtn = $('#add-contact-btn');
    const downloadQrBtn = $('#download-qr-btn');
    const output = $('#output');

    if (!saveProfileBtn || !output) return console.warn('Required UI elements missing');

    let cachedAddresses = null;
    let cachedEmergencyAbi = null;
    let cachedConnected = null;
    let cachedEmergencyContract = null;

    // Connect wallet and load existing profile
    async function connectAndLoadProfile() {
      try {
        const web3 = getWeb3Provider();
        if (!web3) {
          output.textContent = '❌ MetaMask not detected. Please install MetaMask.';
          output.className = 'error';
          return null;
        }

        const addresses = await loadJSONAny(PATHS.addresses);
        cachedAddresses = addresses;

        const emergencyArt = await loadJSONAny(PATHS.emergencyAbi);
        const emergencyAbi = Array.isArray(emergencyArt) ? emergencyArt : (emergencyArt.abi || emergencyArt.output?.abi);
        if (!emergencyAbi) throw new Error('Emergency ABI not found');
        cachedEmergencyAbi = emergencyAbi;

        // Request accounts
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const accounts = await web3.listAccounts();
        const account = accounts[0];
        if (!account) throw new Error('No account found');

        cachedConnected = account;
        const rpc = getRpcProvider();
        cachedEmergencyContract = new ethers.Contract(addresses.EmergencyAccess, emergencyAbi, rpc);

        // Load existing profile
        await loadEmergencyProfile(cachedEmergencyContract, account);

        output.textContent = `✓ Connected: ${account.substring(0, 10)}...`;
        output.className = 'info';

        return account;

      } catch (e) {
        output.textContent = '❌ Error: ' + (e.message || String(e));
        output.className = 'error';
        console.error(e);
        return null;
      }
    }

    // Save emergency profile
    saveProfileBtn.addEventListener('click', async () => {
      saveProfileBtn.disabled = true;
      saveProfileBtn.textContent = 'Saving...';

      try {
        let account = cachedConnected;
        if (!account) {
          account = await connectAndLoadProfile();
          if (!account) return;
        }

        const phone = $('#phone').value.trim();
        const bloodType = $('#blood-type').value.trim();
        const allergiesText = $('#allergies').value.trim();
        const isPublic = $('#is-public').checked;

        if (!phone || !bloodType) {
          output.textContent = '❌ Phone number and blood type are required';
          output.className = 'error';
          saveProfileBtn.disabled = false;
          saveProfileBtn.textContent = 'Save Emergency Profile';
          return;
        }

        const allergies = allergiesText ? allergiesText.split(',').map(a => a.trim()).filter(a => a) : [];

        const web3 = getWeb3Provider();
        const signer = web3.getSigner();
        const emergencyWithSigner = new ethers.Contract(cachedAddresses.EmergencyAccess, cachedEmergencyAbi, signer);

        output.textContent = 'Creating emergency profile...';
        output.className = 'info';

        const tx = await emergencyWithSigner.createEmergencyProfile(phone, bloodType, allergies, isPublic);
        output.textContent = `Transaction sent: ${tx.hash}`;

        const receipt = await tx.wait();

        output.innerHTML = '<span style="color: #28a745; font-weight: bold;">✅ Emergency Profile Created!</span><br/><br/>';
        output.innerHTML += `Blood Type: ${bloodType}<br/>`;
        output.innerHTML += `Allergies: ${allergies.length > 0 ? allergies.join(', ') : 'None'}<br/>`;
        output.innerHTML += `Public Profile: ${isPublic ? 'Yes' : 'No'}<br/>`;
        output.className = 'success';

        // Generate QR code
        generateQRCode(account);

      } catch (e) {
        output.textContent = '❌ Error: ' + (e.message || String(e));
        output.className = 'error';
        console.error(e);
      } finally {
        saveProfileBtn.disabled = false;
        saveProfileBtn.textContent = 'Save Emergency Profile';
      }
    });

    // Add emergency contact
    addContactBtn.addEventListener('click', async () => {
      addContactBtn.disabled = true;
      addContactBtn.textContent = 'Adding...';

      try {
        let account = cachedConnected;
        if (!account) {
          account = await connectAndLoadProfile();
          if (!account) return;
        }

        const name = $('#contact-name').value.trim();
        const relationship = $('#contact-relationship').value.trim();
        const phone = $('#contact-phone').value.trim();

        if (!name || !relationship || !phone) {
          output.textContent = '❌ All contact fields are required';
          output.className = 'error';
          addContactBtn.disabled = false;
          addContactBtn.textContent = 'Add Emergency Contact';
          return;
        }

        const web3 = getWeb3Provider();
        const signer = web3.getSigner();
        const emergencyWithSigner = new ethers.Contract(cachedAddresses.EmergencyAccess, cachedEmergencyAbi, signer);

        output.textContent = 'Adding emergency contact...';
        output.className = 'info';

        const tx = await emergencyWithSigner.addEmergencyContact(name, relationship, phone);
        output.textContent = `Transaction sent: ${tx.hash}`;

        await tx.wait();

        output.innerHTML = '<span style="color: #28a745; font-weight: bold;">✅ Contact Added!</span><br/>Name: ' + name + '<br/>Relationship: ' + relationship;
        output.className = 'success';

        // Clear inputs
        $('#contact-name').value = '';
        $('#contact-relationship').value = '';
        $('#contact-phone').value = '';

        // Reload profile to show updated contacts
        await loadEmergencyProfile(cachedEmergencyContract, account);

      } catch (e) {
        output.textContent = '❌ Error: ' + (e.message || String(e));
        output.className = 'error';
        console.error(e);
      } finally {
        addContactBtn.disabled = false;
        addContactBtn.textContent = 'Add Emergency Contact';
      }
    });

    // Download QR code
    downloadQrBtn.addEventListener('click', () => {
      const canvas = $('#qr-code canvas');
      if (!canvas) {
        output.textContent = '❌ Generate QR code first by saving your emergency profile';
        output.className = 'error';
        return;
      }

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'emergency_qr_code.png';
      link.click();

      output.textContent = '✓ QR code downloaded';
      output.className = 'success';
    });

    // Load profile on page load
    window.addEventListener('DOMContentLoaded', async () => {
      output.textContent = 'Connecting to wallet...';
      output.className = 'info';
      await connectAndLoadProfile();
    });
  }

  window.addEventListener('DOMContentLoaded', init);

})();
