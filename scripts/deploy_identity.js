const hre = require("hardhat");

async function main() {
  const IdentityRegistry = await hre.ethers.getContractFactory("IdentityRegistry");
  const id = await IdentityRegistry.deploy();
  await id.deployed();
  console.log("IdentityRegistry deployed to:", id.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
