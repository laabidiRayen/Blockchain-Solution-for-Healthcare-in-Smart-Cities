// Paillier Homomorphic Encryption Utilities
// Allows computations on encrypted data without decryption

const paillier = require('paillier-bigint');

class PaillierEncryption {
  constructor() {
    this.publicKey = null;
    this.privateKey = null;
  }

  /**
   * Generate a new Paillier key pair
   * keyLength: 2048 for production (slower), 1024 for testing (faster)
   */
  async generateKeyPair(keyLength = 1024) {
    try {
      console.log(`Generating Paillier key pair (${keyLength}-bit)... this may take a moment`);
      const { publicKey, privateKey } = await paillier.generateRandomKeys(keyLength);
      this.publicKey = publicKey;
      this.privateKey = privateKey;
      
      console.log('✓ Key pair generated successfully');
      return { publicKey, privateKey };
    } catch (e) {
      console.error("Failed to generate Paillier keys:", e);
      throw e;
    }
  }

  /**
   * Encrypt a number using the public key
   */
  encryptNumber(plaintext) {
    if (!this.publicKey) throw new Error("Public key not set");
    return this.publicKey.encrypt(BigInt(plaintext));
  }

  /**
   * Encrypt patient data object
   * Encrypts numeric fields (age, heart_rate, blood_pressure, etc.)
   */
  encryptPatientData(patientData) {
    const encrypted = {};
    
    for (const [key, value] of Object.entries(patientData)) {
      if (typeof value === 'number') {
        // Encrypt numeric fields
        encrypted[key] = {
          _encrypted: true,
          ciphertext: this.encryptNumber(value).toString()
        };
      } else if (typeof value === 'string') {
        // Keep string fields as-is (diagnosis, blood type, etc.)
        encrypted[key] = value;
      } else {
        encrypted[key] = value;
      }
    }
    
    return encrypted;
  }

  /**
   * Decrypt a ciphertext using the private key
   */
  decryptNumber(ciphertext) {
    if (!this.privateKey) throw new Error("Private key not set");
    const decrypted = this.privateKey.decrypt(BigInt(ciphertext));
    return Number(decrypted);
  }

  /**
   * Decrypt patient data object
   */
  decryptPatientData(encryptedData) {
    const decrypted = {};
    
    for (const [key, value] of Object.entries(encryptedData)) {
      if (value && value._encrypted && value.ciphertext) {
        decrypted[key] = this.decryptNumber(value.ciphertext);
      } else {
        decrypted[key] = value;
      }
    }
    
    return decrypted;
  }

  /**
   * Add two encrypted numbers (homomorphic property)
   * E(m1) + E(m2) = E(m1 + m2)
   */
  addEncrypted(ciphertext1, ciphertext2) {
    if (!this.publicKey) throw new Error("Public key not set");
    const c1 = BigInt(ciphertext1);
    const c2 = BigInt(ciphertext2);
    return this.publicKey.addition(c1, c2).toString();
  }

  /**
   * Multiply encrypted number by a plaintext constant
   * E(m) * k = E(m * k)
   */
  multiplyEncrypted(ciphertext, scalar) {
    if (!this.publicKey) throw new Error("Public key not set");
    const c = BigInt(ciphertext);
    const k = BigInt(scalar);
    return this.publicKey.multiply(c, k).toString();
  }

  /**
   * Serialize keys to JSON for storage
   */
  serializeKeys() {
    if (!this.publicKey || !this.privateKey) throw new Error("Keys not generated");
    
    return {
      publicKey: {
        n: this.publicKey.n.toString(),
        g: this.publicKey.g.toString()
      },
      privateKey: {
        lambda: this.privateKey.lambda.toString(),
        mu: this.privateKey.mu.toString(),
        publicKey: {
          n: this.publicKey.n.toString(),
          g: this.publicKey.g.toString()
        }
      }
    };
  }

  /**
   * Deserialize keys from JSON
   */
  deserializeKeys(serialized) {
    try {
      const publicKeyData = serialized.publicKey;
      
      this.publicKey = new paillier.PublicKey(
        BigInt(publicKeyData.n),
        BigInt(publicKeyData.g)
      );
      
      this.privateKey = new paillier.PrivateKey(
        BigInt(serialized.privateKey.lambda),
        BigInt(serialized.privateKey.mu),
        this.publicKey
      );
      
      return true;
    } catch (e) {
      console.error("Failed to deserialize keys:", e);
      return false;
    }
  }
}

// Export for use in Node.js or browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PaillierEncryption;
}
