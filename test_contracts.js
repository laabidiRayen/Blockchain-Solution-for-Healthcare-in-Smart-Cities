const RPC_URL = 'http://127.0.0.1:8545';
const ethers = require('ethers');

async function test() {
  const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
  const addresses = {
    IdentityRegistry: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    EHR: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
  };

  console.log("Testing RPC connection...");
  const chainId = await provider.getNetwork();
  console.log("Connected to chainId:", chainId.chainId);

  console.log("\nChecking if contracts exist...");
  const ehrCode = await provider.getCode(addresses.EHR);
  console.log("EHR contract bytecode length:", ehrCode.length);
  
  const idCode = await provider.getCode(addresses.IdentityRegistry);
  console.log("IdentityRegistry contract bytecode length:", idCode.length);

  if (ehrCode === '0x') {
    console.log("\n❌ EHR contract not found at", addresses.EHR);
  } else {
    console.log("✓ EHR contract exists");
  }

  if (idCode === '0x') {
    console.log("❌ IdentityRegistry contract not found at", addresses.IdentityRegistry);
  } else {
    console.log("✓ IdentityRegistry contract exists");
  }

  // Try calling getPatientRecords
  if (ehrCode !== '0x') {
    console.log("\nTrying to call getPatientRecords...");
    const EHR_ABI = [
      {
        "inputs": [{"internalType": "address", "name": "_patient", "type": "address"}],
        "name": "getPatientRecords",
        "outputs": [{"internalType": "uint256[]", "name": "", "type": "uint256[]"}],
        "stateMutability": "view",
        "type": "function"
      }
    ];
    
    const ehrContract = new ethers.Contract(addresses.EHR, EHR_ABI, provider);
    try {
      const testAddr = "0x1234567890123456789012345678901234567890";
      const records = await ehrContract.getPatientRecords(testAddr);
      console.log("✓ getPatientRecords works! Got", records.length, "records for test address");
    } catch (e) {
      console.log("❌ getPatientRecords failed:", e.message);
    }
  }
}

test().catch(console.error);
