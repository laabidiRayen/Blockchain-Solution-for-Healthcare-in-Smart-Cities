const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const addresses = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/common/addresses.json'), 'utf8'));
  const ehrAbi = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/common/abis/EHR.json'), 'utf8'));
  
  const provider = new hre.ethers.providers.JsonRpcProvider('http://127.0.0.1:8545');
  const ehr = new hre.ethers.Contract(addresses.EHR, ehrAbi, provider);
  
  console.log("Testing getPatientRecords...");
  console.log("EHR Address:", addresses.EHR);
  
  // Test with an arbitrary patient address
  const testPatient = "0x1234567890123456789012345678901234567890";
  
  try {
    const records = await ehr.getPatientRecords(testPatient);
    console.log("Success! Records for", testPatient, ":", records);
  } catch (err) {
    console.error("Error calling getPatientRecords:", err.message);
    console.error("Full error:", err);
  }
}

main().catch(console.error);
