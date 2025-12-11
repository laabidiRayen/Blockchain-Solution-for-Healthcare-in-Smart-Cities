(function(){
	'use strict';
	const PATHS = {
		addresses: ['/common/addresses.json','../common/addresses.json','common/addresses.json'],
		ehrAbi: ['/common/abis/EHR.json','../common/abis/EHR.json','common/abis/EHR.json'],
		idAbi: ['/common/abis/IdentityRegistry.json','../common/abis/IdentityRegistry.json','common/abis/IdentityRegistry.json'],
		prescriptionAbi: ['/common/abis/Prescription.json','../common/abis/Prescription.json','common/abis/Prescription.json']
	};
	const RPC_URL = 'http://127.0.0.1:8545';
	const $ = s=>document.querySelector(s);
	async function loadJSON(p){const r=await fetch(p); if(!r.ok) throw new Error('HTTP '+r.status+' '+p); return r.json();}
	async function loadAny(list){let last; for(const p of list){ try{return await loadJSON(p);}catch(e){last=e}} throw last; }
	function rpcProvider(){return new ethers.providers.JsonRpcProvider(RPC_URL)}
	function web3Provider(){return window.ethereum?new ethers.providers.Web3Provider(window.ethereum):null}
	function fmtTS(bn){ try{return new Date(bn.toNumber()*1000).toLocaleString()}catch(e){return String(bn)} }

	async function renderRecords(container, ehrCaller, ids, addresses, ehrAbi, prescriptionAbi){
		container.textContent='';
		if(!ids||ids.length===0){ container.textContent='No records found.'; return; }
		
		for(const item of ids){
			let idStr = null;
			try{
				if(ethers.BigNumber && ethers.BigNumber.isBigNumber(item)) idStr = item.toString();
				else if(typeof item === 'string' && /^\d+$/.test(item)) idStr = item;
			}catch(e){}
			
			if(idStr){
				try{
					const rec = await ehrCaller.records(idStr);
					let recordData = {};
					
					console.log('Record retrieved:', rec);
					console.log('rec.data:', rec.data);
					
					try {
						recordData = JSON.parse(rec.data);
						console.log('Parsed recordData:', recordData);
					} catch (e) { 
						console.error('Parse error:', e.message, 'data was:', rec.data);
					}
					
					const div = document.createElement('div');
					div.className = 'record-item';
					
					const html = `
						<strong>📋 Record #${rec.id.toString()}</strong><br/>
						<strong>Patient:</strong> ${rec.patient}<br/>
						<strong>Doctor/Author:</strong> ${rec.author}<br/><br/>
						
						<strong>Patient Information:</strong><br/>
						Name: ${recordData.name || 'N/A'}<br/>
						Age: ${recordData.age || 'N/A'}<br/>
						Blood Type: ${recordData.blood || 'N/A'}<br/><br/>
						
						<strong>Medical Details:</strong><br/>
						Last Diagnosis: ${recordData.diagnosis || 'N/A'}<br/>
						Allergies: ${recordData.allergies || 'N/A'}<br/>
						Previous Operations: ${recordData.operations || 'N/A'}<br/>
						Prescription: ${recordData.prescription || 'None'}<br/><br/>
						
						<strong>Last Updated:</strong> ${fmtTS(rec.timestamp)}
					`;
					
					div.innerHTML = html;
					
					// Add update button
					const updateBtn = document.createElement('button');
					updateBtn.textContent = '✏️ Update Record';
					updateBtn.style.marginTop = '10px';
					updateBtn.style.background = '#28a745';
					updateBtn.onclick = async () => {
						await showUpdateForm(idStr, rec, recordData, addresses, ehrAbi, prescriptionAbi);
					};
					div.appendChild(updateBtn);
					
					container.appendChild(div);
					
				}catch(e){
					const div = document.createElement('div');
					div.className = 'record-item';
					div.textContent = `Record #${idStr} (error: ${e.message||e})`;
					container.appendChild(div);
				}
			}
		}
	}

	async function showUpdateForm(recordId, rec, recordData, addresses, ehrAbi, prescriptionAbi){
		const output = $('#output');
		const form = document.createElement('div');
		form.style.background = '#f0f4ff';
		form.style.padding = '15px';
		form.style.borderRadius = '6px';
		form.style.marginTop = '15px';
		
		const html = `
			<h3>Update Record #${recordId}</h3>
			<div style="margin-top: 10px;">
				<label>Diagnosis:</label><input type="text" id="upd-diagnosis" placeholder="Diagnosis" value="${recordData.diagnosis || ''}" style="width: 100%; padding: 8px; margin-bottom: 10px;"/>
				
				<label>Allergies:</label><input type="text" id="upd-allergies" placeholder="e.g. Penicillin" value="${recordData.allergies || ''}" style="width: 100%; padding: 8px; margin-bottom: 10px;"/>
				
				<label>Previous Operations:</label><input type="text" id="upd-operations" placeholder="e.g. Appendectomy 2020" value="${recordData.operations || ''}" style="width: 100%; padding: 8px; margin-bottom: 10px;"/>
				
				<label>Prescription:</label><input type="text" id="upd-prescription" placeholder="Prescription details" value="${recordData.prescription || ''}" style="width: 100%; padding: 8px; margin-bottom: 10px;"/>
				
				<div style="display: flex; gap: 10px;">
					<button id="upd-save-btn" style="flex: 1; background: #28a745;">Save Update</button>
					<button id="upd-cancel-btn" style="flex: 1; background: #6c757d;">Cancel</button>
				</div>
			</div>
		`;
		
		form.innerHTML = html;
		output.innerHTML = '';
		output.appendChild(form);
		
		$('#upd-cancel-btn').onclick = () => {
			output.innerHTML = 'Ready to load patient records...';
		};
		
		$('#upd-save-btn').onclick = async () => {
			try {
				const updatedDiagnosis = $('#upd-diagnosis').value?.trim() || recordData.diagnosis || '';
				const updatedAllergies = $('#upd-allergies').value?.trim() || recordData.allergies || '';
				const updatedOperations = $('#upd-operations').value?.trim() || recordData.operations || '';
				const updatedPrescription = $('#upd-prescription').value?.trim() || recordData.prescription || '';
				
				const newData = {
					name: recordData.name || '',
					age: parseInt(recordData.age || 0),
					blood: recordData.blood || '',
					diagnosis: updatedDiagnosis || recordData.diagnosis || '',
					allergies: updatedAllergies || recordData.allergies || '',
					operations: updatedOperations || recordData.operations || '',
					prescription: updatedPrescription || recordData.prescription || '',
					updatedAt: Date.now()
				};
				
				const dataStr = JSON.stringify(newData);
				
				if(!window.ethereum) throw new Error('No wallet detected');
				const web3 = web3Provider();
				await window.ethereum.request({method:'eth_requestAccounts'});
				const signer = web3.getSigner();
				const ehrWithSigner = new ethers.Contract(addresses.EHR, ehrAbi, signer);
				
				output.textContent = 'Updating record...';
				output.className = 'info';
				
				// Update EHR record
				const tx = await ehrWithSigner.updateRecord(recordId, dataStr);
				output.textContent = `EHR Transaction sent: ${tx.hash}\nWaiting for confirmation...`;
				
				await tx.wait();
				
				// Create prescription if prescription field is not empty
				if(updatedPrescription && updatedPrescription.trim() !== '') {
					try {
						output.textContent = 'EHR updated! Creating prescription records...';
						output.className = 'info';
						
						const prescriptionWithSigner = new ethers.Contract(addresses.Prescription, prescriptionAbi, signer);
						
						// Parse prescription format: "medication:dosage, medication:dosage, ..."
						// Split by comma to get individual medicines
						const medicines = updatedPrescription.split(',').map(m => m.trim()).filter(m => m);
						
						console.log('Parsed medicines:', medicines);
						
						let successCount = 0;
						let failedMedicines = [];
						
						// Create prescription for each medicine
						for(const medicineEntry of medicines) {
							try {
								let medication = medicineEntry;
								let dosage = 'As prescribed';
								
								// Check if format is "medication:dosage"
								if(medicineEntry.includes(':')) {
									const [med, dose] = medicineEntry.split(':').map(p => p.trim());
									medication = med;
									dosage = dose;
								}
								
								console.log('Creating prescription for:', { medication, dosage, patient: rec.patient });
								
								const rxTx = await prescriptionWithSigner.createPrescription(rec.patient, medication, dosage);
								await rxTx.wait();
								successCount++;
								
							} catch(e) {
								console.error('Failed to create prescription for', medicineEntry, ':', e);
								failedMedicines.push(medicineEntry);
							}
						}
						
						output.innerHTML = '<span style="color: #28a745; font-weight: bold;">✅ Record and Prescriptions created successfully!</span><br/><br/>Updated data:<br/>';
						output.innerHTML += `Name: ${newData.name}<br/>Age: ${newData.age}<br/>Blood: ${newData.blood}<br/>`;
						output.innerHTML += `Diagnosis: ${newData.diagnosis}<br/>Allergies: ${newData.allergies}<br/>Operations: ${newData.operations}<br/>`;
						output.innerHTML += `<strong>Prescriptions created: ${successCount}/${medicines.length}</strong><br/>`;
						
						if(failedMedicines.length > 0) {
							output.innerHTML += `<br/>⚠️ Failed to create: ${failedMedicines.join(', ')}<br/>`;
							output.className = 'warning';
						} else {
							output.className = 'success';
						}
						
					} catch(e) {
						console.error('Prescription creation failed:', e);
						output.innerHTML = '<span style="color: #28a745; font-weight: bold;">✅ Record updated!</span><br/>⚠️ Warning: Prescription creation failed: ' + (e.message || e) + '<br/><br/>Updated data:<br/>';
						output.innerHTML += `Name: ${newData.name}<br/>Age: ${newData.age}<br/>Blood: ${newData.blood}<br/>`;
						output.innerHTML += `Diagnosis: ${newData.diagnosis}<br/>Allergies: ${newData.allergies}<br/>Operations: ${newData.operations}<br/>`;
						output.className = 'warning';
					}
				} else {
					output.innerHTML = '<span style="color: #28a745; font-weight: bold;">✅ Record updated successfully!</span><br/><br/>Updated data:<br/>';
					output.innerHTML += `Name: ${newData.name}<br/>Age: ${newData.age}<br/>Blood: ${newData.blood}<br/>`;
					output.innerHTML += `Diagnosis: ${newData.diagnosis}<br/>Allergies: ${newData.allergies}<br/>Operations: ${newData.operations}<br/>`;
					output.className = 'success';
				}
				
			} catch(e) {
				output.textContent = '❌ Update failed: ' + (e.message || e);
				output.className = 'error';
				console.error(e);
			}
		};
	}

	async function init(){
		const loadBtn = $('#load-patient');
		const addrIn = $('#patient-address');
		const output = $('#output');
		const connectBtn = $('#connect-wallet');
		const connInfo = $('#connected-info');
		
		if(!loadBtn||!output) return;
		let cachedConnected = null;
		let cachedAddresses = null;
		let cachedEhrAbi = null;
		let cachedPrescriptionAbi = null;

		async function connectWallet(){
			const web3 = web3Provider();
			if(!web3) return null;
			try{
				await window.ethereum.request({method:'eth_requestAccounts'});
				const list = await web3.listAccounts();
				const a = (list && list[0])?list[0]:null;
				cachedConnected = a;
				if(connInfo) connInfo.innerHTML = a ? `<span class="connected">✓ Connected: ${a.substring(0,10)}...</span>` : '';
				return a;
			}catch(e){ console.error('connect error', e); return null }
		}

		if(connectBtn){
			connectBtn.addEventListener('click', async ()=>{
				connectBtn.disabled = true;
				connectBtn.textContent = 'Connecting...';
				try{ await connectWallet(); }finally{ connectBtn.disabled = false; connectBtn.textContent = 'Connect Wallet'; }
			});
		}

		loadBtn.addEventListener('click', async ()=>{
			loadBtn.disabled=true;
			loadBtn.textContent='Loading...';
			output.textContent='';
			output.className='';

			try{
				// Load addresses and ABI
				const addresses = await loadAny(PATHS.addresses);
				cachedAddresses = addresses;
				const ehrArt = await loadAny(PATHS.ehrAbi);
				const ehrAbi = Array.isArray(ehrArt)?ehrArt:(ehrArt.abi||ehrArt.output?.abi);
				if(!ehrAbi) throw new Error('EHR ABI not found');
				cachedEhrAbi = ehrAbi;

				const prescriptionArt = await loadAny(PATHS.prescriptionAbi);
				const prescriptionAbi = Array.isArray(prescriptionArt)?prescriptionArt:(prescriptionArt.abi||prescriptionArt.output?.abi);
				if(!prescriptionAbi) throw new Error('Prescription ABI not found');
				cachedPrescriptionAbi = prescriptionAbi;

				const rpc = rpcProvider();
				const rpcEhr = new ethers.Contract(addresses.EHR, ehrAbi, rpc);

				// Get target address
				const target = (addrIn && addrIn.value) ? addrIn.value : cachedConnected;
				if(!target){ 
					output.textContent='❌ No patient address provided. Enter address or connect your wallet.';
					output.className='error';
					return; 
				}

				// Validate address
				if(!ethers.utils.isAddress(target)){
					output.textContent='❌ Invalid patient address format.';
					output.className='error';
					return;
				}

				output.textContent = 'Loading records...';
				output.className = 'info';

				let ids;
				try{ 
					ids = await rpcEhr.getPatientRecords(target);
				}catch(e){ 
					throw new Error('Failed to load records: ' + (e.message || String(e)));
				}

				output.textContent = '';
				output.className = '';

				if(!ids || ids.length === 0){
					output.textContent = 'No records found for this patient.';
					output.className = 'info';
				}else{
					await renderRecords(output, rpcEhr, ids, addresses, ehrAbi, prescriptionAbi);
				}

			}catch(err){
				output.textContent='❌ Error: '+(err.message||String(err));
				output.className='error';
				console.error(err);
			}finally{
				loadBtn.disabled=false;
				loadBtn.textContent='Load Records';
			}
		});
	}

	window.addEventListener('DOMContentLoaded', init);
})();
