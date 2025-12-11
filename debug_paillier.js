const paillier = require('paillier-bigint');

async function debug() {
  console.log('Testing paillier-bigint library...\n');
  
  const { publicKey, privateKey } = await paillier.generateRandomKeys(512);
  
  console.log('Public Key properties:');
  console.log(Object.keys(publicKey));
  console.log('\nPublic Key:');
  console.log(publicKey);
  
  console.log('\n\nPrivate Key properties:');
  console.log(Object.keys(privateKey));
  console.log('\nPrivate Key:');
  console.log(privateKey);
  
  // Test encryption
  console.log('\n\nTesting encryption:');
  const m1 = 10n;
  const m2 = 5n;
  
  const c1 = publicKey.encrypt(m1);
  const c2 = publicKey.encrypt(m2);
  
  console.log(`Plaintext 1: ${m1}`);
  console.log(`Plaintext 2: ${m2}`);
  console.log(`Ciphertext 1: ${c1.toString().substring(0, 50)}...`);
  console.log(`Ciphertext 2: ${c2.toString().substring(0, 50)}...`);
  
  // Test addition
  const c3 = publicKey.addition(c1, c2);
  const d3 = privateKey.decrypt(c3);
  console.log(`\nAddition: E(10) + E(5) decrypts to ${d3} (should be 15)`);
}

debug().catch(console.error);
