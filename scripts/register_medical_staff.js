const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    const [deployer, medical1, patient1] = await hre.ethers.getSigners();
    
    // Load contract addresses
    const addressFile = path.join(__dirname, '../frontend/common/addresses.json');
    const addresses = JSON.parse(fs.readFileSync(addressFile, 'utf8'));
    
    const IDENTITY_REGISTRY_ADDRESS = addresses.IdentityRegistry;
    
    const IDENTITY_REGISTRY_ABI = [
        "function registerIdentity(address _user, string memory _name, string memory _role) external",
        "function identities(address) external view returns (address, address, string memory, uint256)"
    ];
    
    const identityRegistry = await hre.ethers.getContractAt(
        IDENTITY_REGISTRY_ABI,
        IDENTITY_REGISTRY_ADDRESS
    );
    
    console.log("📋 Registering sample identities...\n");
    
    // Register medical staff
    console.log("Registering medical staff...");
    const medicalAddress = medical1.address;
    let tx = await identityRegistry.registerIdentity(medicalAddress, "Dr. Alice Smith", "medical_staff");
    await tx.wait();
    console.log(`✅ Registered ${medicalAddress} as medical_staff\n`);
    
    // Register patient
    console.log("Registering patient...");
    const patientAddress = patient1.address;
    tx = await identityRegistry.registerIdentity(patientAddress, "John Doe", "patient");
    await tx.wait();
    console.log(`✅ Registered ${patientAddress} as patient\n`);
    
    // Also register the first hardhat account (0xf39F...) for testing
    console.log("Registering first hardhat account as medical_staff...");
    const firstAccount = deployer.address;
    tx = await identityRegistry.registerIdentity(firstAccount, "Dr. Bob Johnson", "medical_staff");
    await tx.wait();
    console.log(`✅ Registered ${firstAccount} as medical_staff\n`);
    
    console.log("Sample identities created:");
    console.log(`  Deployer (first account): ${deployer.address} - medical_staff`);
    console.log(`  Medical Staff: ${medicalAddress} - medical_staff`);
    console.log(`  Patient: ${patientAddress} - patient`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
