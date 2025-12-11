const hre = require('hardhat');
const fs = require('fs');

async function main(){
  const { ethers } = hre;
  const root = __dirname + '/..';
  const addresses = JSON.parse(fs.readFileSync(root + '/frontend/common/addresses.json','utf8'));
  const ehrAbiJson = JSON.parse(fs.readFileSync(root + '/frontend/common/abis/EHR.json','utf8'));
  const ehrAbi = Array.isArray(ehrAbiJson) ? ehrAbiJson : (ehrAbiJson.abi || ehrAbiJson.output?.abi);

  const idAbiJson = JSON.parse(fs.readFileSync(root + '/frontend/common/abis/IdentityRegistry.json','utf8'));
  const idAbi = Array.isArray(idAbiJson) ? idAbiJson : (idAbiJson.abi || idAbiJson.output?.abi);

  const signers = await ethers.getSigners();
  const medical = signers[0];
  const patient = signers[1];
  console.log('Medical:', medical.address);
  console.log('Patient:', patient.address);

  const provider = ethers.provider || new ethers.providers.JsonRpcProvider('http://127.0.0.1:8545');
  const ehr = new ethers.Contract(addresses.EHR, ehrAbi, provider);

  // Read contract references
  const idAddr = await ehr.identityRegistry();
  console.log('EHR.identityRegistry:', idAddr);
  const id = new ethers.Contract(idAddr, idAbi, provider);
  const ident = await id.getIdentity(medical.address);
  console.log('Identity for medical:', ident);

  // Attempt to send transaction (with signer)
  const ehrWithSigner = ehr.connect(medical);
  console.log('\nSending transaction createRecord(...)');
  try{
    const patientData = JSON.stringify({
      name: "Sample Patient",
      age: 35,
      blood: "B+",
      diagnosis: "Regular Checkup",
      allergies: "None",
      operations: "None",
      prescription: "None"
    });
    const tx = await ehrWithSigner.createRecord(patient.address, patientData);
    console.log('Sent tx hash (pending):', tx.hash);
    const receipt = await tx.wait();
    console.log('Tx mined:', receipt.transactionHash);
    console.log('Receipt status:', receipt.status);
  }catch(err){
    console.error('\nTransaction send failed with error:');
    console.error(err && err.message ? err.message : err);
    // If a tx hash is available on the error object, we can still trace it
    const maybeHash = err.transactionHash || err.txHash || (err.receipt && err.receipt.transactionHash);
    if(maybeHash){
      console.log('Found tx hash in error object:', maybeHash);
      try{
        const trace = await provider.send('debug_traceTransaction',[maybeHash, {}]);
        console.log('Trace result:', JSON.stringify(trace, null, 2).slice(0,2000));
      }catch(te){
        console.error('Trace RPC failed:', te.message || te);
      }
    }else{
      console.log('No tx hash available from the error. Attempting callStatic to reproduce.');
      try{
        const patientData = JSON.stringify({
          name: "Sample Patient",
          age: 35,
          blood: "B+",
          diagnosis: "Regular Checkup",
          allergies: "None",
          operations: "None",
          prescription: "None"
        });
        const callRes = await ehrWithSigner.callStatic.createRecord(patient.address, patientData);
        console.log('callStatic returned:', callRes);
      }catch(callErr){
        console.error('callStatic error:', callErr.message || callErr);
        // try a low-level provider.call to get raw return data
        try{
          const iface = new ethers.utils.Interface(ehrAbi);
          const patientData = JSON.stringify({
            name: "Sample Patient",
            age: 35,
            blood: "B+",
            diagnosis: "Regular Checkup",
            allergies: "None",
            operations: "None",
            prescription: "None"
          });
          const data = iface.encodeFunctionData('createRecord',[patient.address, patientData]);
          const raw = await provider.call({to: addresses.EHR, data, from: medical.address});
          console.log('Raw provider.call result:', raw);
        }catch(rc){
          console.error('Raw call failed:', rc.message || rc);
        }
      }
    }
  }
}

main().catch(e=>{ console.error(e); process.exitCode = 1; });
