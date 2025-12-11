const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

async function main(){
  const root = path.resolve(__dirname, '..');
  const addrPath = path.join(root, 'frontend', 'common', 'addresses.json');
  const abiPath = path.join(root, 'frontend', 'common', 'abis', 'EHR.json');
  if(!fs.existsSync(addrPath) || !fs.existsSync(abiPath)){
    console.error('Missing addresses.json or ABI file at expected paths:', addrPath, abiPath);
    process.exit(2);
  }
  const addresses = JSON.parse(fs.readFileSync(addrPath,'utf8'));
  let abiJson = JSON.parse(fs.readFileSync(abiPath,'utf8'));
  let abi = Array.isArray(abiJson) ? abiJson : (abiJson.abi || abiJson.output?.abi || null);
  if(!abi) {
    console.error('Could not find ABI array inside EHR.json');
    process.exit(3);
  }

  const provider = new ethers.providers.JsonRpcProvider('http://127.0.0.1:8545');
  const accounts = await provider.listAccounts();
  console.log('Provider accounts:', accounts.slice(0,5));

  const ehrAddr = addresses.EHR;
  console.log('Using EHR at', ehrAddr);
  const ehr = new ethers.Contract(ehrAddr, abi, provider);

  // Try fetching records for the first few provider accounts (useful to see patient vs medical)
  for(let i=0;i<Math.min(accounts.length,5);i++){
    const target = accounts[i];
    console.log('\nCalling getPatientRecords for', target);
    try{
      const records = await ehr.getPatientRecords(target);
      console.log('getPatientRecords returned for', target, ':', records);
    }catch(err){
      console.error('CALL ERROR for', target, ':', err.message);
      if(err.error) console.error('Inner error:', err.error);
      if(err.body) console.error('Body:', err.body);
      process.exitCode = 1;
    }
  }

  // Inspect the first record directly if it exists
  try{
    const rec = await ehr.records(1);
    console.log('\nRecord 1 details:', rec);
  }catch(err){
    console.log('\nCould not read records(1):', err.message);
  }

  // Fetch and decode recent EHRCreated events for the contract
  try{
    const iface = new ethers.utils.Interface(abi);
    const logs = await provider.getLogs({ address: ehrAddr, fromBlock: 0, toBlock: 'latest' });
    console.log('\nFound', logs.length, 'logs for EHR contract');
    for(const l of logs){
      try{
        const parsed = iface.parseLog(l);
        console.log('Event:', parsed.name, parsed.args);
      }catch(e){
        // non-decodable log
      }
    }
  }catch(err){
    console.log('Could not fetch/parse logs:', err.message);
  }
}

main();
