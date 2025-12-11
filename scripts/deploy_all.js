const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const IdentityRegistry = await hre.ethers.getContractFactory("IdentityRegistry");
  const EHR = await hre.ethers.getContractFactory("EHR");
  const Prescription = await hre.ethers.getContractFactory("Prescription");
  const IoT = await hre.ethers.getContractFactory("IoTMonitoring");
  const Emergency = await hre.ethers.getContractFactory("EmergencyAccess");

  const id = await IdentityRegistry.deploy();
  await id.deployed();
  console.log("IdentityRegistry:", id.address);

  const ehr = await EHR.deploy(id.address);
  await ehr.deployed();
  console.log("EHR:", ehr.address);

  const rx = await Prescription.deploy();
  await rx.deployed();
  console.log("Prescription:", rx.address);

  const iot = await IoT.deploy();
  await iot.deployed();
  console.log("IoTMonitoring:", iot.address);

  const em = await Emergency.deploy();
  await em.deployed();
  console.log("EmergencyAccess:", em.address);

  // Save addresses to frontend
  const addresses = {
    IdentityRegistry: id.address,
    EHR: ehr.address,
    Prescription: rx.address,
    IoTMonitoring: iot.address,
    EmergencyAccess: em.address
  };
  const addressesPath = path.join(__dirname, '../frontend/common/addresses.json');
  fs.writeFileSync(addressesPath, JSON.stringify(addresses, null, 2));
  console.log("Addresses saved to", addressesPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
