const hre = require("hardhat");

async function main() {
  const Emergency = await hre.ethers.getContractFactory("EmergencyAccess");
  const em = await Emergency.deploy();
  await em.deployed();
  console.log("EmergencyAccess deployed to:", em.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
