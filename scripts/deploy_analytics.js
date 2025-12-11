const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying Public Health Analytics System...\n");

  try {
    // Get signer
    const [deployer] = await ethers.getSigners();
    console.log(`📍 Deploying from: ${deployer.address}\n`);

    // Deploy PublicHealthAnalytics contract
    console.log("📝 Deploying PublicHealthAnalytics contract...");
    const PublicHealthAnalytics = await ethers.getContractFactory("PublicHealthAnalytics");
    
    // Health authority (can be same as deployer for local testing)
    const healthAuthority = deployer.address;
    
    const analytics = await PublicHealthAnalytics.deploy(healthAuthority);
    await analytics.deployed();
    
    console.log(`✅ PublicHealthAnalytics deployed to: ${analytics.address}`);
    console.log(`   Health Authority: ${healthAuthority}\n`);

    // Load existing addresses
    const fs = require('fs');
    const addressPath = './common/addresses.json';
    let addresses = {};
    
    if (fs.existsSync(addressPath)) {
      addresses = JSON.parse(fs.readFileSync(addressPath, 'utf8'));
      console.log("📂 Loaded existing contract addresses");
    }

    // Update with new analytics contract
    addresses.PublicHealthAnalytics = analytics.address;
    addresses.HealthAuthority = healthAuthority;

    // Save addresses
    fs.writeFileSync(addressPath, JSON.stringify(addresses, null, 2));
    console.log(`\n✅ Addresses saved to ${addressPath}\n`);

    // Extract and save ABI
    const abiPath = './common/abis/PublicHealthAnalytics.json';
    const abiDir = './common/abis';
    
    if (!fs.existsSync(abiDir)) {
      fs.mkdirSync(abiDir, { recursive: true });
    }

    const artifact = await hre.artifacts.readArtifact("PublicHealthAnalytics");
    fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
    console.log(`✅ ABI saved to ${abiPath}\n`);

    // Display summary
    console.log("═══════════════════════════════════════════");
    console.log("📊 PUBLIC HEALTH ANALYTICS SYSTEM DEPLOYED");
    console.log("═══════════════════════════════════════════\n");

    console.log("Contract Details:");
    console.log(`  Address: ${analytics.address}`);
    console.log(`  Health Authority: ${healthAuthority}`);
    console.log(`  Network: ${(await ethers.provider.getNetwork()).name}`);
    console.log(`  Block: ${await ethers.provider.getBlockNumber()}\n`);

    console.log("Key Features:");
    console.log("  ✅ Disease prevalence analytics");
    console.log("  ✅ Blood type distribution tracking");
    console.log("  ✅ Homomorphic encryption for sensitive data");
    console.log("  ✅ Research institution management");
    console.log("  ✅ Researcher approval system");
    console.log("  ✅ Public health alert system");
    console.log("  ✅ Complete audit trail\n");

    console.log("Next Steps:");
    console.log("  1. Update frontend with new contract addresses");
    console.log("  2. Access analytics dashboard: http://localhost:3000/analytics/analytics_dashboard.html");
    console.log("  3. Register research institutions: http://localhost:3000/analytics/researcher_portal.html");
    console.log("  4. Run test suite: npx hardhat run scripts/test_analytics.js --network localhost\n");

    // Test basic functionality
    console.log("Testing contract initialization...");
    const isAnalyticsDeployed = await ethers.provider.getCode(analytics.address);
    if (isAnalyticsDeployed !== '0x') {
      console.log("✅ Contract successfully deployed and callable\n");
    }

    console.log("═══════════════════════════════════════════");
    console.log("🎉 DEPLOYMENT COMPLETE!");
    console.log("═══════════════════════════════════════════\n");

  } catch (error) {
    console.error("❌ Deployment failed:", error);
    process.exitCode = 1;
  }
}

main();
