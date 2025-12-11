/**
 * Paillier Encryption Service for Medical Staff Dashboard
 * Manages homomorphic encryption for patient data
 */

const PaillierEncryption = require('../frontend/common/js/paillier-utils.js');
const fs = require('fs');
const path = require('path');

class MedicalEncryptionService {
  constructor() {
    this.encryption = new PaillierEncryption();
    this.keysFile = path.join(__dirname, '../.paillier-keys.json');
    this.initialized = false;
  }

  /**
   * Initialize keys - MUST be called before using service
   */
  async initialize() {
    if (this.initialized) return;
    
    if (fs.existsSync(this.keysFile)) {
      try {
        const serialized = JSON.parse(fs.readFileSync(this.keysFile, 'utf8'));
        this.encryption.deserializeKeys(serialized);
        console.log('✓ Loaded existing Paillier keys');
        this.initialized = true;
        return;
      } catch (e) {
        console.warn('Failed to load keys, generating new ones:', e.message);
      }
    }
    
    await this.generateNewKeys();
    this.initialized = true;
  }

  /**
   * Generate and save new keys
   */
  async generateNewKeys() {
    console.log('Generating Paillier key pair (2048-bit)... this may take a moment');
    await this.encryption.generateKeyPair(2048);
    this.saveKeys();
    console.log('✓ Generated and saved new Paillier keys');
  }

  /**
   * Save keys to file
   */
  saveKeys() {
    const serialized = this.encryption.serializeKeys();
    fs.writeFileSync(this.keysFile, JSON.stringify(serialized, null, 2));
  }

  /**
   * Encrypt patient data
   * @param {Object} patientData - { age, name, blood, diagnosis, heart_rate, etc. }
   * @returns {Object} - { age: {_encrypted, ciphertext}, name: "O+", ... }
   */
  encryptData(patientData) {
    if (!this.initialized) throw new Error('MedicalEncryptionService not initialized. Call await initialize() first.');
    return this.encryption.encryptPatientData(patientData);
  }

  /**
   * Decrypt patient data (only authorized users)
   */
  decryptData(encryptedData) {
    return this.encryption.decryptPatientData(encryptedData);
  }

  /**
   * Get public key for frontend use (sharing with doctors/analysts)
   */
  getPublicKey() {
    return {
      n: this.encryption.publicKey.n.toString(),
      g: this.encryption.publicKey.g.toString(),
      n_squared: this.encryption.publicKey.n_squared.toString()
    };
  }

  /**
   * Add encrypted values (for analytics: sum of ages, etc.)
   */
  addEncrypted(ciphertext1, ciphertext2) {
    return this.encryption.addEncrypted(ciphertext1, ciphertext2);
  }

  /**
   * Multiply encrypted value by scalar (for analytics: average = sum / count)
   */
  multiplyEncrypted(ciphertext, scalar) {
    return this.encryption.multiplyEncrypted(ciphertext, scalar);
  }
}

// Singleton instance
let serviceInstance = null;

function getEncryptionService() {
  if (!serviceInstance) {
    serviceInstance = new MedicalEncryptionService();
  }
  return serviceInstance;
}

module.exports = { MedicalEncryptionService, getEncryptionService };
