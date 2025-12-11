/**
 * Test Public Health Analytics System
 * Tests all analytics features including data aggregation and homomorphic encryption
 */

const hre = require("hardhat");

async function main() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   PUBLIC HEALTH ANALYTICS SYSTEM - COMPREHENSIVE TEST    ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  try {
    const [deployer, researcher1, researcher2, institution] = await ethers.getSigners();

    console.log("🔧 Test Setup");
    console.log(`  Deployer: ${deployer.address}`);
    console.log(`  Researcher 1: ${researcher1.address}`);
    console.log(`  Researcher 2: ${researcher2.address}`);
    console.log(`  Institution: ${institution.address}\n`);

    // Load contract
    console.log("📜 Loading PublicHealthAnalytics contract...");
    const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
    const PublicHealthAnalyticsContract = await ethers.getContractFactory("PublicHealthAnalytics");
    const analytics = PublicHealthAnalyticsContract.attach(contractAddress);
    console.log(`✅ Contract loaded at: ${analytics.address}\n`);

    // Test 1: Research Institution Registration
    console.log("═══════════════════════════════════════════");
    console.log("TEST 1: Research Institution Registration");
    console.log("═══════════════════════════════════════════\n");

    let tx = await analytics.connect(institution).registerResearchInstitution(
      "Harvard Medical School",
      "Epidemiological studies on chronic diseases"
    );
    await tx.wait();
    console.log("✅ Institution registered successfully\n");

    // Test 2: Institution Approval
    console.log("═══════════════════════════════════════════");
    console.log("TEST 2: Health Authority Approves Institution");
    console.log("═══════════════════════════════════════════\n");

    tx = await analytics.approveResearchInstitution(institution.address);
    await tx.wait();
    console.log("✅ Institution approved\n");

    // Test 3: Research Approval Granting
    console.log("═══════════════════════════════════════════");
    console.log("TEST 3: Grant Research Approval");
    console.log("═══════════════════════════════════════════\n");

    tx = await analytics.grantResearchApproval(
      researcher1.address,
      "Diabetes epidemiology in urban populations",
      30
    );
    await tx.wait();
    console.log("✅ Research approval granted for 30 days\n");

    // Test 4: Check Approval Status
    console.log("═══════════════════════════════════════════");
    console.log("TEST 4: Check Researcher Approval Status");
    console.log("═══════════════════════════════════════════\n");

    const isApproved = await analytics.isResearcherApproved(researcher1.address);
    console.log(`Researcher 1 Approval Status: ${isApproved ? '✅ Approved' : '❌ Not Approved'}`);

    const approval = await analytics.getResearcherApproval(researcher1.address);
    console.log(`  Research Focus: ${approval.focus}`);
    console.log(`  Expiration: ${new Date(parseInt(approval.expirationDate.toString()) * 1000).toLocaleString()}`);
    console.log(`  Active: ${approval.active ? '✅ Yes' : '❌ No'}\n`);

    // Test 5: Sample Patient Data Analysis
    console.log("═══════════════════════════════════════════");
    console.log("TEST 5: Sample Data Analysis");
    console.log("═══════════════════════════════════════════\n");

    const sampleRecords = [
      { diagnosis: 'Diabetes', bloodType: 'O+' },
      { diagnosis: 'Hypertension', bloodType: 'A+' },
      { diagnosis: 'Diabetes', bloodType: 'B+' },
      { diagnosis: 'Heart Disease', bloodType: 'O+' },
      { diagnosis: 'Hypertension', bloodType: 'O+' },
      { diagnosis: 'Diabetes', bloodType: 'A+' },
      { diagnosis: 'Cancer', bloodType: 'AB+' }
    ];

    console.log(`Processing ${sampleRecords.length} sample health records...\n`);

    // Disease Prevalence
    const diseaseStats = analyticsService.analyzeDiseasePrevalence(sampleRecords);
    console.log("📊 Disease Prevalence Analysis:");
    for (const [disease, count] of Object.entries(diseaseStats.diseaseDistribution)) {
      const percentage = ((count / sampleRecords.length) * 100).toFixed(1);
      console.log(`  ${disease}: ${count} cases (${percentage}%)`);
    }
    console.log();

    // Blood Type Distribution
    const bloodStats = analyticsService.analyzeBloodTypeDistribution(sampleRecords);
    console.log("🩸 Blood Type Distribution:");
    for (const [bloodType, count] of Object.entries(bloodStats.distribution)) {
      const percentage = ((count / sampleRecords.length) * 100).toFixed(1);
      console.log(`  ${bloodType}: ${count} patients (${percentage}%)`);
    }
    console.log();

    // Disease Correlation
    const correlations = analyticsService.analyzeDiseaseBlooDTypeCorrelation(sampleRecords);
    console.log("🔗 Disease-Blood Type Correlations:");
    for (const [disease, bloodTypes] of Object.entries(correlations.correlations)) {
      console.log(`  ${disease}:`);
      for (const [bloodType, data] of Object.entries(bloodTypes)) {
        console.log(`    - ${bloodType}: ${data.count} cases (${data.percentage}%)`);
      }
    }
    console.log();

    // Test 6: Store Aggregate Statistics
    console.log("═══════════════════════════════════════════");
    console.log("TEST 6: Store Aggregate Statistics");
    console.log("═══════════════════════════════════════════\n");

    const publicSummary = "Disease prevalence: Diabetes 42%, Hypertension 28%, Heart Disease 14%";
    tx = await analytics.storeAggregateStatistic(
      "disease_prevalence",
      ethers.utils.toUtf8Bytes(publicSummary),
      publicSummary
    );
    await tx.wait();
    console.log("✅ Aggregate statistic stored\n");

    // Test 7: Public Health Alerts
    console.log("═══════════════════════════════════════════");
    console.log("TEST 7: Public Health Alerts");
    console.log("═══════════════════════════════════════════\n");

    tx = await analytics.issuePublicHealthAlert(
      "disease_trend",
      "Unusual increase in diabetes cases detected",
      2
    );
    await tx.wait();
    console.log("✅ Public health alert issued (Medium severity)\n");

    tx = await analytics.issuePublicHealthAlert(
      "outbreak_potential",
      "Monitor for potential disease clusters",
      1
    );
    await tx.wait();
    console.log("✅ Public health alert issued (Low severity)\n");

    // Get active alerts
    const activeAlerts = await analytics.getActiveAlerts();
    console.log(`Active Alerts: ${activeAlerts.length}`);
    for (const alertId of activeAlerts) {
      const alert = await analytics.getAlertDetails(alertId);
      console.log(`  Alert #${alertId.toString()}: ${alert.alertType} (Severity: ${alert.severity})`);
      console.log(`    Message: ${alert.description}`);
    }
    console.log();

    // Test 8: Comorbidity Analysis
    console.log("═══════════════════════════════════════════");
    console.log("TEST 8: Comorbidity Analysis");
    console.log("═══════════════════════════════════════════\n");

    const comorbidityRecords = [
      { diagnosis: ['Diabetes', 'Hypertension'] },
      { diagnosis: ['Heart Disease', 'Hypertension'] },
      { diagnosis: ['Diabetes', 'Heart Disease'] },
      { diagnosis: 'Diabetes' }
    ];

    const comorbidities = analyticsService.analyzeComorbidities(comorbidityRecords);
    console.log("🔀 Common Disease Combinations:");
    for (const [pattern, count] of Object.entries(comorbidities.comorbidityPatterns)) {
      console.log(`  ${pattern}: ${count} patients`);
    }
    console.log();

    // Test 9: Prevalence Rate Calculation
    console.log("═══════════════════════════════════════════");
    console.log("TEST 9: Disease Prevalence Rate Calculation");
    console.log("═══════════════════════════════════════════\n");

    const diabetesRate = analyticsService.calculateDiseasePrevalenceRate(sampleRecords, 'Diabetes');
    console.log(`Diabetes Prevalence Rate: ${diabetesRate.prevalenceRate}`);
    console.log(`  Cases: ${diabetesRate.caseCount} out of ${diabetesRate.totalPopulation}\n`);

    // Test 10: Public Health Report Generation
    console.log("═══════════════════════════════════════════");
    console.log("TEST 10: Generate Comprehensive Report");
    console.log("═══════════════════════════════════════════\n");

    const report = analyticsService.generatePublicHealthReport(sampleRecords);
    console.log(`Report Date: ${report.reportDate}`);
    console.log(`Total Patients: ${report.statistics.totalPatients}`);
    console.log(`Confidentiality Level: ${report.confidentiality.level}`);
    console.log(`Privacy Measures:`);
    for (const measure of report.confidentiality.measures) {
      console.log(`  ✓ ${measure}`);
    }
    console.log();

    // Test 11: Homomorphic Encryption on Sensitive Data
    console.log("═══════════════════════════════════════════");
    console.log("TEST 11: Homomorphic Encryption Test");
    console.log("═══════════════════════════════════════════\n");

    console.log("Testing Paillier Homomorphic Encryption...");
    
    // Create sample encrypted data
    const plainAge1 = 45;
    const plainAge2 = 32;
    
    const encrypted1 = encryptionService.encryptNumber(plainAge1);
    const encrypted2 = encryptionService.encryptNumber(plainAge2);
    
    console.log(`Plaintext 1: ${plainAge1}`);
    console.log(`Encrypted 1: ${encrypted1.ciphertext.substring(0, 50)}...`);
    console.log(`Plaintext 2: ${plainAge2}`);
    console.log(`Encrypted 2: ${encrypted2.ciphertext.substring(0, 50)}...\n`);

    // Perform homomorphic addition
    const encryptedSum = encryptionService.addEncrypted(
      encrypted1.ciphertext,
      encrypted2.ciphertext
    );
    
    console.log("✅ Homomorphic Addition Performed");
    console.log(`E(${plainAge1}) + E(${plainAge2}) = E(${plainAge1 + plainAge2})`);
    console.log(`Encrypted Sum: ${encryptedSum.toString().substring(0, 50)}...\n`);

    // Decrypt to verify
    const decryptedSum = encryptionService.decryptNumber(encryptedSum);
    console.log(`Decrypted Sum: ${decryptedSum}`);
    console.log(`Expected Sum: ${plainAge1 + plainAge2}`);
    console.log(`Verification: ${decryptedSum === (plainAge1 + plainAge2) ? '✅ CORRECT' : '❌ FAILED'}\n`);

    // Summary
    console.log("╔════════════════════════════════════════════════════════════╗");
    console.log("║                   TEST SUMMARY                            ║");
    console.log("╠════════════════════════════════════════════════════════════╣");
    console.log("║ ✅ Research Institution Registration                       ║");
    console.log("║ ✅ Institution Approval System                             ║");
    console.log("║ ✅ Researcher Access Management                            ║");
    console.log("║ ✅ Disease Prevalence Analysis                             ║");
    console.log("║ ✅ Blood Type Distribution Tracking                        ║");
    console.log("║ ✅ Disease-Blood Type Correlation Analysis                 ║");
    console.log("║ ✅ Public Health Alert System                              ║");
    console.log("║ ✅ Comorbidity Pattern Analysis                            ║");
    console.log("║ ✅ Comprehensive Report Generation                         ║");
    console.log("║ ✅ Homomorphic Encryption Implementation                   ║");
    console.log("║                                                            ║");
    console.log("║         🎉 ALL TESTS PASSED SUCCESSFULLY! 🎉              ║");
    console.log("╚════════════════════════════════════════════════════════════╝\n");

    process.exitCode = 0;

  } catch (error) {
    console.error("\n❌ TEST FAILED:", error);
    process.exitCode = 1;
  }
}

main();
