const hre = require('hardhat');
const fs = require('fs');

async function main() {
  const { ethers } = hre;
  const addresses = JSON.parse(fs.readFileSync('./frontend/common/addresses.json', 'utf8'));
  const ehrAbi = JSON.parse(fs.readFileSync('./frontend/common/abis/EHR.json', 'utf8')).abi;
  const idAbi = JSON.parse(fs.readFileSync('./frontend/common/abis/IdentityRegistry.json', 'utf8')).abi;

  const signers = await ethers.getSigners();
  const medical = signers[0];
  const patient = signers[1];

  console.log('Testing update flow...');
  console.log('Medical:', medical.address);
  console.log('Patient:', patient.address);

  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, medical);

  // Create a record with full patient data
  console.log('\n=== Creating initial record ===');
  const initialData = {
    name: "John Doe",
    age: 35,
    blood: "O+",
    diagnosis: "Hypertension",
    allergies: "Penicillin",
    operations: "Appendectomy 2015",
    prescription: "Lisinopril 10mg daily"
  };
  
  const initialDataStr = JSON.stringify(initialData);
  console.log('Creating record with data:', initialData);
  
  const tx1 = await ehr.createRecord(patient.address, initialDataStr);
  const receipt1 = await tx1.wait();
  console.log('✅ Record created, tx:', receipt1.transactionHash);

  // Load and display the record
  console.log('\n=== Loading initial record ===');
  const ids = await ehr.getPatientRecords(patient.address);
  console.log('Record IDs:', ids.map(id => id.toString()));
  
  const recordId = ids[0].toString();
  const rec1 = await ehr.records(recordId);
  console.log('Record retrieved:');
  console.log('  ID:', rec1.id.toString());
  console.log('  Patient:', rec1.patient);
  console.log('  Author:', rec1.author);
  console.log('  Data:', rec1.data);
  
  try {
    const parsed = JSON.parse(rec1.data);
    console.log('  Parsed Data:');
    console.log('    Name:', parsed.name);
    console.log('    Age:', parsed.age);
    console.log('    Blood Type:', parsed.blood);
    console.log('    Diagnosis:', parsed.diagnosis);
    console.log('    Allergies:', parsed.allergies);
    console.log('    Operations:', parsed.operations);
    console.log('    Prescription:', parsed.prescription);
  } catch (e) {
    console.error('Failed to parse data:', e.message);
  }

  // Update the record - change operations and diagnosis
  console.log('\n=== Updating record ===');
  const updatedData = {
    name: parsed.name,
    age: parseInt(parsed.age),
    blood: parsed.blood,
    diagnosis: "Hypertension - Controlled", // Changed
    allergies: parsed.allergies,
    operations: "Appendectomy 2015, Knee Surgery 2022", // Changed
    prescription: parsed.prescription,
    updatedAt: Date.now()
  };
  
  const updatedDataStr = JSON.stringify(updatedData);
  console.log('Updating record with data:', updatedData);
  
  const tx2 = await ehr.updateRecord(recordId, updatedDataStr);
  const receipt2 = await tx2.wait();
  console.log('✅ Record updated, tx:', receipt2.transactionHash);

  // Load and display the updated record
  console.log('\n=== Loading updated record ===');
  const rec2 = await ehr.records(recordId);
  console.log('Updated record retrieved:');
  console.log('  Data:', rec2.data);
  
  try {
    const parsedUpdated = JSON.parse(rec2.data);
    console.log('  Parsed Data:');
    console.log('    Name:', parsedUpdated.name);
    console.log('    Age:', parsedUpdated.age);
    console.log('    Blood Type:', parsedUpdated.blood);
    console.log('    Diagnosis:', parsedUpdated.diagnosis);
    console.log('    Allergies:', parsedUpdated.allergies);
    console.log('    Operations:', parsedUpdated.operations);
    console.log('    Prescription:', parsedUpdated.prescription);
    
    // Verify changes
    if (parsedUpdated.diagnosis === "Hypertension - Controlled" && 
        parsedUpdated.operations.includes("Knee Surgery 2022")) {
      console.log('\n✅ SUCCESS: Data was properly stored and updated!');
    } else {
      console.log('\n❌ FAILURE: Data did not update properly');
    }
  } catch (e) {
    console.error('Failed to parse updated data:', e.message);
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
