const hre = require('hardhat');
const fs = require('fs');

async function main(){
  const { ethers } = hre;
  const addresses = JSON.parse(fs.readFileSync('./frontend/common/addresses.json','utf8'));
  const ehrAbi = JSON.parse(fs.readFileSync('./frontend/common/abis/EHR.json','utf8')).abi;

  const signers = await ethers.getSigners();
  const medical = signers[0];
  const patient = signers[1];

  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, ethers.provider);
  const connected = ehr.connect(medical);
  console.log('Simulating callStatic.createRecord...');
  try{
    const patientData = JSON.stringify({
      name: "Simulation Patient",
      age: 45,
      blood: "AB+",
      diagnosis: "Test Record",
      allergies: "None",
      operations: "None",
      prescription: "None"
    });
    const res = await connected.callStatic.createRecord(patient.address, patientData);
    console.log('callStatic result:', res);
  }catch(err){
    console.error('callStatic reverted:', err);
  }
}

main().catch(e=>{console.error(e); process.exitCode=1});
