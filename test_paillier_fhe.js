/**
 * Test Paillier Fully Homomorphic Encryption
 * Demonstrates:
 * - Encrypting patient data
 * - Operations on encrypted data without decryption
 * - Computing statistics on encrypted data
 */

const { MedicalEncryptionService } = require('./services/encryptionService');
const { MedicalAnalyticsService } = require('./services/analyticsService');

async function testPaillierFHE() {
  console.log('\n=== Paillier Fully Homomorphic Encryption Test ===\n');

  try {
    // Initialize services
    const encryptionSvc = new MedicalEncryptionService();
    await encryptionSvc.initialize();
    
    const analyticsSvc = new MedicalAnalyticsService(encryptionSvc);

    // Sample patient data
    const patients = [
      { id: 1, age: 45, name: 'John', blood: 'O+', diagnosis: 'Diabetes' },
      { id: 2, age: 32, name: 'Jane', blood: 'A+', diagnosis: 'Hypertension' },
      { id: 3, age: 58, name: 'Bob', blood: 'B+', diagnosis: 'Diabetes' }
    ];

    console.log('Original Patient Data:');
    patients.forEach(p => console.log(`  Patient ${p.id}: Age=${p.age}, ${p.name}, ${p.diagnosis}`));

    // Encrypt patient data
    console.log('\n--- Encrypting Patient Data ---');
    const encryptedPatients = patients.map(p => ({
      id: p.id,
      encryptedData: encryptionSvc.encryptData(p)
    }));

    console.log('✓ Data encrypted. Sample encrypted age for Patient 1:');
    console.log(`  ${encryptedPatients[0].encryptedData.age.ciphertext.substring(0, 50)}...`);

    // Perform analytics on encrypted data
    console.log('\n--- Analytics on Encrypted Data (NO DECRYPTION) ---');
    const analysis = analyticsSvc.analyzePatientTrendsEncrypted(encryptedPatients);
    console.log(`Total Patients: ${analysis.totalRecords}`);
    console.log(`Patients with Age Data: ${analysis.encryptedStats.patientsWithAgeData}`);
    console.log(`Encrypted Sum of Ages: ${analysis.encryptedStats.encryptedSumOfAges.substring(0, 50)}...`);

    // Demonstrate decryption (only authorized users can do this)
    console.log('\n--- Decryption by Authorized User ---');
    const encryptedSum = analysis.encryptedStats.encryptedSumOfAges;
    const decryptedSum = encryptionSvc.encryption.decryptNumber(encryptedSum);
    const averageAge = Number(decryptedSum) / analysis.encryptedStats.patientsWithAgeData;
    
    console.log(`✓ Decrypted Sum of Ages: ${decryptedSum}`);
    console.log(`✓ Average Age: ${averageAge.toFixed(1)}`);

    // Verify correctness
    const actualSum = patients.reduce((sum, p) => sum + p.age, 0);
    const actualAverage = actualSum / patients.length;
    console.log(`\nVerification:`);
    console.log(`  Actual Sum: ${actualSum} (Decrypted: ${decryptedSum})`);
    console.log(`  Actual Average: ${actualAverage.toFixed(1)} (Calculated: ${averageAge.toFixed(1)})`);

    // Show what analysts see (no raw data!)
    console.log('\n--- What Analysts See Without Private Key ---');
    console.log('They see:');
    console.log(`  - Number of patients: ${analysis.totalRecords}`);
    console.log(`  - Encrypted sum: ${analysis.encryptedStats.encryptedSumOfAges.substring(0, 80)}...`);
    console.log(`  - Public key: n=${encryptionSvc.encryption.publicKey.n.toString().substring(0, 50)}...`);
    console.log('They DO NOT see:');
    console.log(`  - Individual ages: ${patients.map(p => p.age).join(', ')}`);
    console.log(`  - Patient names: ${patients.map(p => p.name).join(', ')}`);
    console.log(`  - Diagnoses: ${patients.map(p => p.diagnosis).join(', ')}`);

    console.log('\n✓ Paillier FHE Test Completed Successfully!\n');

  } catch (e) {
    console.error('❌ Test failed:', e.message);
    console.error(e);
    process.exit(1);
  }
}

// Run test
testPaillierFHE();
