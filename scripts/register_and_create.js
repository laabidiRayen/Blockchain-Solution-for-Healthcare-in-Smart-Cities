// registers an address in IdentityRegistry as 'medical' and creates a sample EHR record
async function main() {
  const hre = require('hardhat');
  const { ethers } = hre;
  const target = process.env.TARGET_ADDRESS;
  if (!target) {
    console.error('Usage: set TARGET_ADDRESS env var to the address to register');
    process.exit(1);
  }
  if (!ethers.utils.isAddress(target)) {
    console.error('TARGET_ADDRESS is not a valid address:', target);
    process.exit(1);
  }

  console.log('Using target address:', target);

  // read deployed addresses from frontend/common/addresses.json (fallback if present)
  const fs = require('fs');
  const path = require('path');
  const addrsPath = path.resolve(__dirname, '..', 'frontend', 'common', 'addresses.json');
  let addresses = {};
  if (fs.existsSync(addrsPath)) {
    addresses = JSON.parse(fs.readFileSync(addrsPath, 'utf8'));
  } else {
    console.warn('addresses.json not found at', addrsPath, '— attempting to continue using on-chain names');
  }

  const signers = await ethers.getSigners();
  const deployer = signers[0];
  console.log('Using deployer address:', deployer.address);

  // Get IdentityRegistry contract
  const identityAddr = addresses.IdentityRegistry;
  if (!identityAddr) {
    console.error('IdentityRegistry address not found in frontend/common/addresses.json');
    process.exit(1);
  }
  const identity = await ethers.getContractAt('IdentityRegistry', identityAddr, deployer);

  // Register identity (wrap in try/catch if already exists)
  try {
    console.log('Registering identity on', identityAddr);
    const tx = await identity.registerIdentity(target, 'MetaMaskUser', 'medical');
    console.log('registerIdentity tx:', tx.hash);
    await tx.wait();
    console.log('Identity registered.');
  } catch (e) {
    console.warn('registerIdentity failed (maybe already exists):', e.message || e);
  }

  // Create sample EHR record for the target
  const ehrAddr = addresses.EHR;
  if (!ehrAddr) {
    console.error('EHR address not found in frontend/common/addresses.json');
    process.exit(1);
  }
  const ehr = await ethers.getContractAt('EHR', ehrAddr, deployer);
  try {
    console.log('Creating sample record in EHR:', ehrAddr);
    const patientData = JSON.stringify({
      name: "MetaMaskUser",
      age: 40,
      blood: "A+",
      diagnosis: "Routine Checkup",
      allergies: "Penicillin",
      operations: "None",
      prescription: "Aspirin 100mg"
    });
    const tx2 = await ehr.createRecord(target, patientData);
    console.log('createRecord tx:', tx2.hash);
    await tx2.wait();
    console.log('Sample record created.');
  } catch (e) {
    console.error('createRecord failed:', e.message || e);
    process.exit(1);
  }

  // Fetch and print records for verification
  try {
    const ids = await ehr.getPatientRecords(target);
    console.log('getPatientRecords ->', ids.map(i => i.toString()));
    if (ids.length > 0) {
      const first = ids[0].toString();
      const rec = await ehr.records(first);
      console.log('records(%s) =', first, {
        id: rec.id.toString(),
        patient: rec.patient,
        author: rec.author,
        data: rec.data,
        timestamp: rec.timestamp.toString()
      });
    }
  } catch (e) {
    console.error('Verification read failed:', e.message || e);
  }
}

main().then(()=>process.exit(0)).catch(err=>{ console.error(err); process.exit(1); });
