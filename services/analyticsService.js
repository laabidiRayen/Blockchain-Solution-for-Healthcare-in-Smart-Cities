/**
 * Medical Analytics Service
 * Performs computations on homomorphically encrypted patient data
 * WITHOUT decrypting the raw data
 * 
 * Example: Calculate average age of patients with diagnosis "Diabetes"
 * - Get encrypted ages from blockchain
 * - Sum encrypted ages (homomorphic addition)
 * - Result is encrypted sum
 * - Only authorized users can decrypt the final result
 */

class MedicalAnalyticsService {
  constructor(encryptionService = null) {
    this.encryptionService = encryptionService;
  }

  /**
   * Set encryption service (call this after initializing encryptionService)
   */
  setEncryptionService(encryptionService) {
    this.encryptionService = encryptionService;
  }

  /**
   * Aggregate encrypted numeric values (SUM operation)
   * Example: Sum all ages of patients
   * 
   * @param {Array<string>} encryptedValues - Array of encrypted numbers as strings
   * @returns {string} - Encrypted sum (can only be decrypted with private key)
   */
  sumEncryptedValues(encryptedValues) {
    if (encryptedValues.length === 0) return 0;
    if (!this.encryptionService) throw new Error('Encryption service not set');
    
    let result = encryptedValues[0];
    for (let i = 1; i < encryptedValues.length; i++) {
      result = this.encryptionService.addEncrypted(result, encryptedValues[i]);
    }
    return result;
  }

  /**
   * Calculate encrypted average (SUM / COUNT)
   * Note: Division is NOT supported in Paillier FHE
   * So we return: encrypted_sum and count separately
   * Doctor/Analyst decrypts sum and manually divides
   * 
   * @param {Array<string>} encryptedValues - Array of encrypted numbers
   * @returns {Object} - { encryptedSum: "...", count: N }
   */
  averageEncryptedValues(encryptedValues) {
    const encryptedSum = this.sumEncryptedValues(encryptedValues);
    return {
      encryptedSum,
      count: encryptedValues.length,
      note: 'Divide decrypted_sum by count to get average'
    };
  }

  /**
   * Scale encrypted value by a scalar
   * Example: multiply age by 2
   * 
   * @param {string} encryptedValue - Encrypted number
   * @param {number} scalar - Scalar multiplier
   * @returns {string} - Encrypted result
   */
  scaleEncryptedValue(encryptedValue, scalar) {
    if (!this.encryptionService) throw new Error('Encryption service not set');
    return this.encryptionService.multiplyEncrypted(encryptedValue, scalar);
  }

  /**
   * Compute statistics on encrypted data
   * Returns encrypted statistics that only authorized users can decrypt
   * 
   * @param {Array<Object>} patientRecords - Records with encrypted data
   * @returns {Object} - Encrypted statistics
   */
  computeEncryptedStatistics(patientRecords) {
    const encryptedAges = patientRecords
      .filter(r => r.encryptedData && r.encryptedData.age && r.encryptedData.age._encrypted)
      .map(r => r.encryptedData.age.ciphertext);

    if (encryptedAges.length === 0) {
      return { error: 'No encrypted age data available' };
    }

    const encryptedSum = this.sumEncryptedValues(encryptedAges);
    
    return {
      totalPatients: patientRecords.length,
      patientsWithAgeData: encryptedAges.length,
      encryptedSumOfAges: encryptedSum,
      note: 'Only authorized users with private key can decrypt these values',
      decryptionInstructions: 'Use privateKey.decrypt(encryptedSum) to get actual sum'
    };
  }

  /**
   * Get public key for sharing with analysts who need to work with encrypted data
   */
  getPublicKey() {
    if (!this.encryptionService) throw new Error('Encryption service not set');
    return this.encryptionService.encryption.publicKey;
  }

  /**
   * Example: Analyze trends WITHOUT seeing raw data
   * Returns encrypted analysis results
   */
  analyzePatientTrendsEncrypted(patientRecords) {
    const publicKeyData = this.encryptionService.encryption.publicKey;
    const analysis = {
      timestamp: Date.now(),
      totalRecords: patientRecords.length,
      encryptedStats: this.computeEncryptedStatistics(patientRecords),
      publicKey: {
        n: publicKeyData.n.toString().substring(0, 100) + '...',
        g: publicKeyData.g.toString().substring(0, 100) + '...'
      },
      note: 'This analysis was performed on encrypted data. No raw patient data was exposed.'
    };
    return analysis;
  }
}

module.exports = { MedicalAnalyticsService };
