/**
 * Debug script to check what records exist in the EHR contract
 */

const ethers = require('ethers');
const fs = require('fs');
const path = require('path');

const RPC_URL = 'http://127.0.0.1:8545';
const addresses = JSON.parse(fs.readFileSync(path.join(__dirname, 'common/addresses.json'), 'utf8'));
const ehrFile = JSON.parse(fs.readFileSync(path.join(__dirname, 'common/abis/EHR.json'), 'utf8'));
const ehrAbi = ehrFile.abi || ehrFile;

async function debug() {
  const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, provider);
  
  console.log('\n=== EHR Contract Debug ===\n');
  console.log('EHR Address:', addresses.EHR);
  
  // Check nextId to see if records were created
  const nextId = await ehr.nextId();
  console.log('Next Record ID:', nextId.toString());
  
  if (nextId.toNumber() === 1) {
    console.log('\n❌ No records have been created yet (nextId is still 1)');
    return;
  }
  
  // List all records
  console.log('\nRecords:');
  for (let i = 1; i < nextId; i++) {
    try {
      const rec = await ehr.records(i);
      console.log(`\nRecord ${i}:`);
      console.log(`  Patient: ${rec.patient}`);
      console.log(`  Author: ${rec.author}`);
      console.log(`  DataHash: ${rec.dataHash}`);
      console.log(`  Timestamp: ${rec.timestamp.toString()}`);
    } catch (e) {
      console.log(`  Error fetching record ${i}:`, e.message);
    }
  }
  
  // Test getPatientRecords for each address that created records
  console.log('\n\nTesting getPatientRecords:');
  
  // Test with a sample address (you should replace this)
  const testAddr = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'; // First Hardhat account
  
  try {
    const records = await ehr.getPatientRecords(testAddr);
    console.log(`\nPatient ${testAddr}:`);
    console.log(`  Record IDs: ${records.map(r => r.toString()).join(', ')}`);
  } catch (e) {
    console.log(`\nError querying patient ${testAddr}:`, e.message);
  }
}

debug().catch(console.error);
