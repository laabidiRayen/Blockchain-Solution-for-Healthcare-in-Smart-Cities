# Smart City Healthcare

This repository is a scaffold for a Smart City Healthcare blockchain project.

Structure:
- `contracts/`: Solidity contracts (IdentityRegistry, EHR, Prescription, IoTMonitoring, EmergencyAccess, optional master contract)
- `scripts/`: deploy scripts for each contract and `deploy_all.js`
- `frontend/`: simple HTML/JS placeholders for different user roles
- `test/`: test skeletons using Hardhat
- `hardhat.config.js` and `package.json`

Getting started:
1. Install dependencies: `npm install`
2. Compile: `npx hardhat compile`
3. Run tests: `npx hardhat test`
4. Deploy locally: `npx hardhat node` then run `node scripts/deploy_all.js` (adjust network configuration)

Customize contracts and front-end as needed.

* Start a Hardhat node (if not running): (runs the backend of the project)
npx hardhat node

* Redeploy contracts
npx hardhat run scripts/deploy_all.js --network localhost

* (Optional) Register sample identities (medical + patient) using the project script:
npx hardhat run scripts/interact_example.js --network localhost

This script uses the Hardhat node signers. It will register a medical identity and a patient identity and attempt a sample create.




to run the project follow these steps:
restart the Hardhat node
run front and end 
* npx hardhat node
* node scripts/serve_frontend.js

redeploy the contracts:
npx hardhat run scripts/deploy_all.js --network localhost

Register identities again:
npx hardhat run scripts/register_medical_staff.js --network localhost