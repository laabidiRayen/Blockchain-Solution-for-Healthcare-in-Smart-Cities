const hre = require("hardhat");

async function main() {
  const IoT = await hre.ethers.getContractFactory("IoTMonitoring");
  const iot = await IoT.deploy();
  await iot.deployed();
  console.log("IoTMonitoring deployed to:", iot.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
