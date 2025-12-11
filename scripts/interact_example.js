const hre = require("hardhat");
const fs = require('fs');

async function main() {
  const { ethers } = hre;
  const artifactsPath = "./frontend/common/abis";
  const addresses = JSON.parse(fs.readFileSync('./frontend/common/addresses.json', 'utf8'));

  const signers = await ethers.getSigners();
  const medical = signers[0];
  const patient = signers[1] || signers[0];
  console.log('Medical account:', medical.address);
  console.log('Patient account:', patient.address);

  const idAbi = JSON.parse(fs.readFileSync(`${artifactsPath}/IdentityRegistry.json`, 'utf8')).abi;
  const ehrAbi = JSON.parse(fs.readFileSync(`${artifactsPath}/EHR.json`, 'utf8')).abi;

  const id = new ethers.Contract(addresses.IdentityRegistry, idAbi, medical);
  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, medical);

  // Example: register identity for signer
  // Register a medical staff and a patient (if not already registered)
  try {
    const tx = await id.registerIdentity(medical.address, "Dr. Alice", "medical");
    await tx.wait();
    console.log('Registered medical identity for', medical.address);
  } catch (err) {
    console.error('Medical registration may already exist:', err.message);
  }
  try {
    // register patient using the medical signer to call registerIdentity
    const txp = await id.registerIdentity(patient.address, "Bob Patient", "patient");
    await txp.wait();
    console.log('Registered patient identity for', patient.address);
  } catch (err) {
    console.error('Patient registration may already exist:', err.message);
  }

  // Example: create a basic EHR record
  try {
    const patientData = JSON.stringify({
      name: "Bob Patient",
      age: 30,
      blood: "O+",
      diagnosis: "Hypertension",
      allergies: "None",
      operations: "None",
      prescription: "Lisinopril 10mg"
    });
    const tx2 = await ehr.createRecord(patient.address, patientData);
    const receipt = await tx2.wait();
    console.log('Created EHR record for patient', patient.address, 'tx:', receipt.transactionHash);
  } catch (err) {
    console.error('Error creating EHR record:', err.message);
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
