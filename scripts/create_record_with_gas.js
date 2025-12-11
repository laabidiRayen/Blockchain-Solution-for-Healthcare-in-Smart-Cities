const hre = require('hardhat');
const fs = require('fs');

async function main(){
  const { ethers } = hre;
  const addresses = JSON.parse(fs.readFileSync('./frontend/common/addresses.json','utf8'));
  const artifactsPath = './frontend/common/abis';
  const ehrAbi = JSON.parse(fs.readFileSync(`${artifactsPath}/EHR.json`, 'utf8')).abi;

  const signers = await ethers.getSigners();
  const medical = signers[0];
  const patient = signers[1] || signers[0];

  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, medical);
  console.log('Attempting createRecord with explicit gasLimit...');
  try{
    const patientData = JSON.stringify({
      name: "Gas Test Patient",
      age: 50,
      blood: "O-",
      diagnosis: "Test Record with Gas Limit",
      allergies: "None",
      operations: "None",
      prescription: "None"
    });
    const tx = await ehr.createRecord(patient.address, patientData, { gasLimit: 1000000 });
    const receipt = await tx.wait();
    console.log('Created record tx:', receipt.transactionHash);
  }catch(err){
    console.error('Failed:', err.message);
  }
}

main().catch(e=>{console.error(e); process.exitCode=1});
