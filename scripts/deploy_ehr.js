const hre = require("hardhat");

async function main() {
  const EHR = await hre.ethers.getContractFactory("EHR");
  const ehr = await EHR.deploy();
  await ehr.deployed();
  console.log("EHR deployed to:", ehr.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
