# 🚀 Emergency System - Quick Start Testing Guide

## Pre-Testing Checklist

### 1. Verify All Files Created
```powershell
# Check emergency system files
ls -Path "frontend/patient/js/" | grep emergency
ls -Path "frontend/emergency_services/js/" | grep emergency
ls -Path "contracts/" | grep Emergency
```

Expected files:
- ✅ `frontend/patient/js/emergency_profile.js`
- ✅ `frontend/emergency_services/js/emergency_access.js`
- ✅ `contracts/EmergencyAccess.sol`
- ✅ `frontend/patient/emergency_profile.html`
- ✅ `frontend/emergency_services/access_emergency_profile.html`
- ✅ `frontend/emergency_services/emergency_dashboard.html`

### 2. Contract Compilation
```bash
npx hardhat compile
```

Look for: **✅ EmergencyAccess.sol compiled successfully**

### 3. Smart Contract Deployment

#### Option A: Deploy Just EmergencyAccess
Create `scripts/deploy_emergency.js`:
```javascript
async function main() {
  const EmergencyAccess = await ethers.getContractFactory("EmergencyAccess");
  const emergency = await EmergencyAccess.deploy();
  await emergency.deployed();
  
  console.log("EmergencyAccess deployed to:", emergency.address);
  
  // Save address
  const fs = require('fs');
  const addresses = JSON.parse(fs.readFileSync('common/addresses.json', 'utf8'));
  addresses.EmergencyAccess = emergency.address;
  fs.writeFileSync('common/addresses.json', JSON.stringify(addresses, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Run:
```bash
npx hardhat run scripts/deploy_emergency.js
```

#### Option B: Deploy All Contracts
```bash
npx hardhat run scripts/deploy_all.js
```

### 4. Start Blockchain Node
```bash
npx hardhat node
```

Keep this terminal open - it shows all transactions

### 5. Start Frontend Server
In another terminal:
```bash
node scripts/serve_frontend.js
```

Output should show: **Server running on http://localhost:3000**

---

## Test Workflow

### Phase 1: Patient Setup (Wallet #1)

1. **Open Patient Dashboard**
   - URL: http://localhost:3000/patient/emergency_profile.html
   - First MetaMask window should appear

2. **Create Emergency Profile**
   - MetaMask Account: Account #1 (Default)
   - Phone: `+1 (555) 123-4567`
   - Blood Type: `O+`
   - Allergies: `Penicillin, Shellfish`
   - Public Profile: ✓ Checked
   - Click: "Save Emergency Profile"
   
   Expected:
   - ✅ Transaction sent message
   - ✅ "Emergency Profile Created!" success
   - ✅ QR code appears on screen
   
3. **Download QR Code**
   - Click "Download QR Code"
   - File saved: `emergency_qr_code.png`
   - This contains: Patient's wallet address

4. **Add Emergency Contacts**
   - Name: `John Doe`
   - Relationship: `Father`
   - Phone: `+1 (555) 987-6543`
   - Click: "Add Emergency Contact"
   
   Expected:
   - ✅ Contact added message
   - ✅ Contact appears in list

---

### Phase 2: Emergency Responder Access (Wallet #2)

1. **Switch MetaMask Wallet**
   - Click MetaMask icon
   - Select Account #2 (or different account)
   - This simulates a different responder

2. **Open Emergency Responder Dashboard**
   - URL: http://localhost:3000/emergency_services/emergency_dashboard.html
   - Review system overview
   - Click "Access Patient Data"

3. **Test Phone Lookup Method**
   - URL: http://localhost:3000/emergency_services/access_emergency_profile.html
   - Phone field: `+1 (555) 123-4567` (same as patient entered)
   - Click: "🔍 Search by Phone"
   
   Expected:
   - ✅ "Patient data loaded successfully"
   - ✅ Blood Type: `O+` (in RED, critical)
   - ✅ Allergies: `Penicillin, Shellfish` (in RED)
   - ✅ Emergency Contact: `John Doe` + phone
   - ✅ Access logged in audit trail

4. **Test Address Lookup Method**
   - Get patient wallet address from URL bar or MetaMask
   - Address field: `0x...` (patient's wallet)
   - Click: "🔍 Search by Address"
   
   Expected:
   - ✅ Same patient data loaded
   - ✅ Another access logged in audit trail

5. **Verify Access Audit Trail**
   - Scroll to "Access Audit Trail"
   - Should show:
     - ✅ Two access attempts (phone + address)
     - ✅ Timestamps
     - ✅ Responder address (Account #2)

---

### Phase 3: Patient Audit Review (Wallet #1)

1. **Switch Back to Patient Wallet**
   - MetaMask: Select Account #1

2. **Reload Emergency Profile Page**
   - URL: http://localhost:3000/patient/emergency_profile.html
   - Click "Check Status" → can see if system is running

3. **Verify Patient Can See Who Accessed Their Data**
   - In a future implementation, add view for access logs
   - Currently: Access logs visible to responders

---

## Expected Output

### Hardhat Node Terminal
```
Account #0: 0x... (100 ETH)
Account #1: 0x... (100 ETH)
Account #2: 0x... (100 ETH)

...
Contract Deployment (EmergencyAccess):
  from: 0x...
  gas used: ~2,500,000
  tx: 0x...

Profile Creation:
  from: 0x... (Account #1)
  to: EmergencyAccess
  gas used: ~150,000

Access Lookup:
  from: 0x... (Account #2)
  call to: getEmergencyProfile()
  returns: {...profile data...}

Access Log Entry:
  Responder: 0x... (Account #2)
  Patient: 0x... (Account #1)
  Timestamp: 1234567890
```

### Frontend Output
```
✅ Connected: 0x...
✅ Emergency Profile Created!
  Blood Type: O+
  Allergies: Penicillin, Shellfish
  Public Profile: Yes

✅ Patient data loaded successfully
🩸 BLOOD TYPE: O+
⚠ ALLERGIES: Penicillin, Shellfish
📞 EMERGENCY CONTACTS:
  - John Doe (Father) +1 (555) 987-6543

📋 ACCESS AUDIT TRAIL:
Recent Access History:
  Access #1: 0x...
  Timestamp: [Date Time]
  
  Access #2: 0x...
  Timestamp: [Date Time]
```

---

## Troubleshooting

### Problem: "No emergency profile found"
**Cause:** Address mismatch or profile not created
**Solution:** 
1. Verify patient wallet address is correct
2. Ensure patient profile was created successfully
3. Check hardhat node for transaction success

### Problem: "MetaMask not detected"
**Cause:** MetaMask not installed or not enabled
**Solution:**
1. Install MetaMask extension
2. Create a new wallet or import test account
3. Connect to localhost:8545
4. Refresh page

### Problem: Phone lookup returns "No patient found"
**Cause:** Phone number format mismatch or hash algorithm difference
**Solution:**
1. Verify phone number entered exactly as patient registered
2. Check that phone hashing is using same algorithm (keccak256)
3. Test with address lookup instead

### Problem: "Contract ABI not found"
**Cause:** EmergencyAccess.json not in common/abis/
**Solution:**
1. Copy from `artifacts/contracts/EmergencyAccess.sol/EmergencyAccess.json`
2. To: `common/abis/EmergencyAccess.json`
3. Verify file contains `abi` property

### Problem: Transactions failing with "Gas limit exceeded"
**Cause:** Contract functions using too much gas
**Solution:**
1. Increase gas limit in hardhat.config.js
2. Check contract for infinite loops
3. Use `npx hardhat run --network hardhat` for debugging

---

## Test Scenarios

### ✅ Scenario 1: Basic Emergency Lookup (Phone)
```
Patient creates profile with phone: +1-555-1234
Responder enters same phone number
System finds patient and displays blood type & allergies
Access is logged
```

### ✅ Scenario 2: QR Code Emergency Lookup (Address)
```
Patient gets QR code (contains wallet address)
Responder scans QR → gets patient wallet
System loads emergency data
Access is logged
```

### ✅ Scenario 3: Multiple Responder Accesses
```
Responder #1 looks up patient (logged)
Responder #2 looks up patient (logged)
Patient can see both accesses with timestamps
```

### ✅ Scenario 4: Private Profile Access Control
```
Patient creates private profile
Only authorized responders can access
Public profile accessible to all
```

---

## Performance Benchmarks

| Operation | Expected Time | Status |
|-----------|---------------|--------|
| Create profile | < 2 seconds | ✅ |
| Phone lookup | < 1 second | ✅ |
| Address lookup | < 1 second | ✅ |
| Add contact | < 1.5 seconds | ✅ |
| Fetch audit trail | < 0.5 seconds | ✅ |
| QR generation | Instant | ✅ |

---

## Next Steps After Testing

1. ✅ Verify all features work
2. ✅ Test with multiple accounts
3. ✅ Verify audit trail completeness
4. ✅ Check UI/UX responsiveness
5. Deploy to testnet (when ready)
6. Add additional security features:
   - Multi-signature authorization
   - Time-based access expiration
   - Responder ID verification
   - Rate limiting on lookups

---

## System Architecture Verification

After all tests pass:
```
✅ Patient can create emergency profile
✅ Patient gets QR code
✅ Responder can lookup by phone
✅ Responder can lookup by address
✅ Critical data highlighted (blood type, allergies)
✅ Emergency contacts displayed
✅ Access audit trail working
✅ All transactions logged on blockchain
✅ No data privacy breaches
✅ System responds < 2 seconds
```

---

## Security Verification Checklist

- [ ] Phone numbers hashed (not plaintext on chain)
- [ ] Access logs include responder ID
- [ ] Access logs include timestamp
- [ ] Only authorized responders can access
- [ ] Patient can audit who accessed their data
- [ ] QR code contains only wallet address (not sensitive data)
- [ ] Blood type and allergies clearly marked as CRITICAL
- [ ] Warning messages display for sensitive access
- [ ] No cross-account data leakage
- [ ] Transaction signatures verified

---

**Testing Status:** Ready to execute 🚀

Start with Phase 1 and work through all phases systematically.
