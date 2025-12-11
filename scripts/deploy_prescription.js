const hre = require("hardhat");

async function main() {
  const Prescription = await hre.ethers.getContractFactory("Prescription");
  const rx = await Prescription.deploy();
  await rx.deployed();
  console.log("Prescription deployed to:", rx.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
