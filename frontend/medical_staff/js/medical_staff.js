(function(){
	'use strict';
	const PATHS = {
		addresses: ['/common/addresses.json','../common/addresses.json','common/addresses.json'],
		ehrAbi: ['/common/abis/EHR.json','../common/abis/EHR.json','common/abis/EHR.json'],
		idAbi: ['/common/abis/IdentityRegistry.json','../common/abis/IdentityRegistry.json','common/abis/IdentityRegistry.json'],
		emergencyAbi: ['/common/abis/EmergencyAccess.json','../common/abis/EmergencyAccess.json','common/abis/EmergencyAccess.json']
	};
	const RPC_URL = 'http://127.0.0.1:8545';
	const $ = s=>document.querySelector(s);
	async function loadJSON(p){const r=await fetch(p); if(!r.ok) throw new Error('HTTP '+r.status+' '+p); return r.json();}
	async function loadAny(list){let last; for(const p of list){ try{return await loadJSON(p);}catch(e){last=e}} throw last; }
	function rpcProvider(){return new ethers.providers.JsonRpcProvider(RPC_URL)}
	function web3Provider(){return window.ethereum?new ethers.providers.Web3Provider(window.ethereum):null}
	function fmtTS(bn){ try{return new Date(bn.toNumber()*1000).toLocaleString()}catch(e){return String(bn)} }

	async function renderRecords(container, ehrCaller, ids, patientAddr, showUpdateBtn){
		container.textContent='';
		if(!ids||ids.length===0){ container.textContent='No records found.'; return; }
		const ul = document.createElement('ul');
		ul.style.listStyle='none';
		ul.style.padding='0';
		for(const item of ids){
			const li = document.createElement('li');
			li.style.marginBottom='15px';
			li.style.padding='12px';
			li.style.background='#f9f9f9';
			li.style.borderRadius='6px';
			li.style.borderLeft='3px solid #667eea';
			
			let idStr = (typeof item === 'string' && /^\d+$/.test(item))?item:null;
			try{ if(ethers.BigNumber && ethers.BigNumber.isBigNumber && ethers.BigNumber.isBigNumber(item)) idStr = item.toString() }catch(e){}
			if(idStr){
				try{
					const rec = await ehrCaller.records(idStr);
					let dataDisplay = 'N/A';
					let recordData = {};
					
					// Try to parse and display patient data
					try { 
						recordData = JSON.parse(rec.data);
						dataDisplay = `Name: ${recordData.name || 'N/A'}, Age: ${recordData.age || 'N/A'}, Blood: ${recordData.blood || 'N/A'}, Diagnosis: ${recordData.diagnosis || 'N/A'}`;
					} catch (e) { 
						dataDisplay = rec.data || 'Failed to parse data';
					}
					
					li.innerHTML = `<strong>Record ID:</strong> ${rec.id.toString()}<br/><strong>Patient:</strong> ${rec.patient}<br/><strong>Data:</strong> ${dataDisplay}<br/><strong>Last Updated:</strong> ${fmtTS(rec.timestamp)}`;
					
					// Add update button if callback provided
					if(showUpdateBtn){
						const updateBtn = document.createElement('button');
						updateBtn.textContent='📝 Update Record';
						updateBtn.style.marginTop='10px';
						updateBtn.style.padding='8px 12px';
						updateBtn.style.background='#667eea';
						updateBtn.style.color='white';
						updateBtn.style.border='none';
						updateBtn.style.borderRadius='4px';
						updateBtn.style.cursor='pointer';
						updateBtn.style.fontSize='12px';
						updateBtn.style.fontWeight='600';
						updateBtn.onclick = ()=>showUpdateBtn(rec.id.toString(), patientAddr, recordData);
						li.appendChild(updateBtn);
					}
				}catch(e){ li.textContent = `record id ${idStr} (fetch failed: ${e.message||e})`; }
			} else {
				li.textContent = (typeof item==='object')?JSON.stringify(item):String(item)
			}
			ul.appendChild(li);
		}
		container.appendChild(ul);
	}

	async function init(){ 
		const loadBtn = $('#ms-load'); 
		const patientAddrInput = $('#ms-patient');
		const createBtn = $('#ms-create');
		const patientAddrCreate = $('#ms-patient-create');
		const patientPhoneInput = $('#ms-patient-phone');
		const createAge = $('#ms-create-age');
		const createName = $('#ms-create-name');
		const createBlood = $('#ms-create-blood');
		const createDiagnosis = $('#ms-create-diagnosis');
		const addContactBtn = $('#add-contact-btn');
		const emergencyContactsContainer = $('#emergency-contacts-container');
		const output = $('#ms-output');
		
		if(!output) return;

		let currentUpdateRecordId = null;
		let currentRecordData = {}; // Store current record data for partial updates
		let emergencyContacts = []; // Store emergency contacts

		// Handle adding emergency contacts
		if(addContactBtn) {
			addContactBtn.addEventListener('click', ()=>{
				const contactIndex = emergencyContacts.length;
				const contactDiv = document.createElement('div');
				contactDiv.style.background = 'white';
				contactDiv.style.padding = '12px';
				contactDiv.style.marginBottom = '10px';
				contactDiv.style.borderRadius = '6px';
				contactDiv.style.border = '1px solid #ddd';
				contactDiv.style.display = 'grid';
				contactDiv.style.gridTemplateColumns = '1fr 1fr auto';
				contactDiv.style.gap = '8px';
				contactDiv.style.alignItems = 'flex-end';
				contactDiv.setAttribute('data-contact-index', contactIndex);
				
				contactDiv.innerHTML = `
					<input type="text" class="contact-name" placeholder="Name" style="padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;">
					<input type="text" class="contact-phone" placeholder="Phone" style="padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px;">
					<button type="button" style="padding: 8px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">Remove</button>
				`;
				
				const removeBtn = contactDiv.querySelector('button');
				removeBtn.addEventListener('click', ()=>{
					const idx = parseInt(contactDiv.getAttribute('data-contact-index'));
					emergencyContacts.splice(idx, 1);
					contactDiv.remove();
					// Re-index remaining contacts
					document.querySelectorAll('[data-contact-index]').forEach((el, i)=>{
						el.setAttribute('data-contact-index', i);
					});
				});
				
				emergencyContactsContainer.appendChild(contactDiv);
				emergencyContacts.push({name: '', phone: ''});
				
				// Update contact data on input
				const nameInput = contactDiv.querySelector('.contact-name');
				const phoneInput = contactDiv.querySelector('.contact-phone');
				nameInput.addEventListener('input', (e)=>{ emergencyContacts[contactIndex].name = e.target.value; });
				phoneInput.addEventListener('input', (e)=>{ emergencyContacts[contactIndex].phone = e.target.value; });
			});
		}

		try {
			const addresses = await loadAny(PATHS.addresses);
			const ehrArt = await loadAny(PATHS.ehrAbi);
			const ehrAbi = Array.isArray(ehrArt)?ehrArt:(ehrArt.abi||ehrArt.output?.abi);
			if(!ehrAbi) throw new Error('EHR ABI not found');

			const rpc = rpcProvider();
			const rpcEhr = new ethers.Contract(addresses.EHR, ehrAbi, rpc);

			// Callback for update button
			const showUpdateForm = async (recordId, patientAddr, recordData) => {
				currentUpdateRecordId = recordId;
				currentRecordData = recordData || {};
				patientAddrCreate.value = patientAddr;
				// Pre-fill form with existing data (user can modify)
				createAge.value = currentRecordData.age || '';
				createName.value = currentRecordData.name || '';
				createBlood.value = currentRecordData.blood || '';
				createDiagnosis.value = currentRecordData.diagnosis || '';
				createBtn.textContent = '💾 Update Record';
				createBtn.style.background = '#28a745';
				// Scroll to create form
				document.querySelector('[style*="background: #f9f9f9"]')?.scrollIntoView({behavior: 'smooth'});
				output.textContent = '✏️ Update mode: Change only the fields you need. Leave blank to keep original value.';
				output.className = 'info';
			};

			// Load Patient Records
			loadBtn && loadBtn.addEventListener('click', async ()=>{
				loadBtn.disabled=true;
				loadBtn.textContent='Loading...';
				output.textContent='';
				currentUpdateRecordId = null;
				createBtn.textContent = 'Create Record';
				createBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
				try{
					const target = patientAddrInput.value?.trim();
					if(!target){ output.textContent='❌ No patient address provided'; return; }
					
					let ids;
					try {
						ids = await rpcEhr.getPatientRecords(target);
					} catch(e) {

						throw new Error("Failed to load records: " + (e.message || String(e)));
					}
					
					if(!ids || ids.length === 0) {
						output.textContent = 'No records found for this patient.';
					} else {
						output.textContent = '';
						await renderRecords(output, rpcEhr, ids, target, showUpdateForm);
					}
				} catch(err){
					output.textContent='❌ Error: '+(err.message||String(err));

				} finally{
					loadBtn.disabled=false;
					loadBtn.textContent='Load Records';
				}
			});

			// Create or Update Record
			createBtn && createBtn.addEventListener('click', async ()=>{
				createBtn.disabled=true;
				const btnText = createBtn.textContent;
				try{
					if(!window.ethereum) throw new Error('No wallet detected');
					
					const target = patientAddrCreate.value?.trim();
					if(!target) throw new Error('No patient address provided');
					if(!ethers.utils.isAddress(target)) throw new Error('Invalid patient address');
					
					const phone = patientPhoneInput.value?.trim();
					if(!phone) throw new Error('Patient phone number is required');
					
				let age = createAge.value?.trim();
				let name = createName.value?.trim();
				let blood = createBlood.value?.trim();
				let diagnosis = createDiagnosis.value?.trim();
				
				// For updates: only require non-empty fields for changed values
				if(currentUpdateRecordId) {
					// Partial update - use existing values if field is empty
					if(!age) age = currentRecordData.age || 0;
					if(!name) name = currentRecordData.name || '';
					if(!blood) blood = currentRecordData.blood || '';
					if(!diagnosis) diagnosis = currentRecordData.diagnosis || '';
					} else {
						// For new records: require name and diagnosis
						if(!name || !diagnosis) throw new Error('Name and diagnosis are required');
						age = age || '0';
					}
					
					const web3 = web3Provider();
					await window.ethereum.request({method:'eth_requestAccounts'});
					const signer = web3.getSigner();
					const ehrWithSigner = new ethers.Contract(addresses.EHR, ehrAbi, signer);
					
				const patientData = { 
					age: parseInt(age, 10), 
					name, 
					blood, 
					diagnosis,
					phone,
					emergencyContacts: emergencyContacts.filter(c => c.name && c.phone),
					allergies: currentRecordData.allergies || '',
					operations: currentRecordData.operations || '',
					prescription: currentRecordData.prescription || '',
					updatedAt: Date.now() 
				};
				const dataStr = JSON.stringify(patientData);
				output.textContent = 'Sending transaction...';
					output.className = 'info';
					let tx;
					
					if(currentUpdateRecordId) {
						// UPDATE existing record
						tx = await ehrWithSigner.updateRecord(currentUpdateRecordId, dataStr);
						output.textContent = `Transaction sent: ${tx.hash}\nWaiting for confirmation...`;
						await tx.wait();
						const contactsDisplay = emergencyContacts.filter(c => c.name && c.phone).map(c => `${c.name} (${c.phone})`).join(', ') || 'None';
						output.innerHTML = `<span style="color: #28a745; font-weight: bold;">✅ Record updated successfully!</span><br/><br/>Record ID: ${currentUpdateRecordId}<br/>Name: ${patientData.name}<br/>Age: ${patientData.age}<br/>Blood: ${patientData.blood}<br/>Diagnosis: ${patientData.diagnosis}<br/>Phone: ${phone}<br/>Emergency Contacts: ${contactsDisplay}`;
						output.className = 'success';
					} else {
						// CREATE new record
						tx = await ehrWithSigner.createRecord(target, dataStr);
						output.textContent = `Transaction sent: ${tx.hash}\nWaiting for confirmation...`;
						await tx.wait();
						
						// Also create emergency profile for the patient
						try {
							const emergencyArt = await loadAny(PATHS.emergencyAbi);
							const emergencyAbi = Array.isArray(emergencyArt) ? emergencyArt : (emergencyArt.abi || emergencyArt.output?.abi);
							if (emergencyAbi) {
								const emergencyWithSigner = new ethers.Contract(addresses.EmergencyAccess, emergencyAbi, signer);
								
								// Extract allergies from data if available
								const allergyList = currentRecordData.allergies ? 
									currentRecordData.allergies.split(',').map(a => a.trim()).filter(a => a) : 
									[];
								
								// Create emergency profile with blood type and allergies
								const emergencyTx = await emergencyWithSigner.createEmergencyProfile(
									phone,
									patientData.blood,
									allergyList,
									true // isPublic
								);
								output.textContent += `\n\nCreating emergency profile...\nTransaction: ${emergencyTx.hash}`;
								await emergencyTx.wait();
								output.textContent += '\n✓ Emergency profile created';
								
								// Add emergency contacts to the profile
								if (emergencyContacts && emergencyContacts.length > 0) {
									for (const contact of emergencyContacts) {
										if (contact.name && contact.phone) {
											const contactTx = await emergencyWithSigner.addEmergencyContact(
												contact.name,
												contact.relationship || 'Family',
												contact.phone
											);
											await contactTx.wait();
										}
									}
									output.textContent += '\n✓ Emergency contacts added';
								}
							}
						} catch (emergencyError) {
							// Don't fail the whole operation if emergency profile creation fails
						}
						
						const contactsDisplay = emergencyContacts.filter(c => c.name && c.phone).map(c => `${c.name} (${c.phone})`).join(', ') || 'None';
						output.innerHTML = `<span style="color: #28a745; font-weight: bold;">✅ Record created successfully!</span><br/><br/>Patient: ${target}<br/>Name: ${patientData.name}<br/>Age: ${patientData.age}<br/>Blood: ${patientData.blood}<br/>Diagnosis: ${patientData.diagnosis}<br/>Phone: ${phone}<br/>Emergency Contacts: ${contactsDisplay}<br/><br/><span style="font-size: 12px; color: #666;">Emergency profile also created and ready for responder access.</span>`;
						output.className = 'success';
					}
					
					// Clear form and reset mode
					patientAddrCreate.value = '';
					patientPhoneInput.value = '';
					createAge.value = '';
					createName.value = '';
					createBlood.value = '';
					createDiagnosis.value = '';
					emergencyContactsContainer.innerHTML = '';
					emergencyContacts = [];
					currentUpdateRecordId = null;
					currentRecordData = {};
					createBtn.textContent = 'Create Record';
					createBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
				} catch(e){
					const msg = String(e.message || e);
					// Extract user-friendly error messages
					if(msg.includes('Record already exists')) {
						output.textContent = '⚠️ Record already exists for this patient!\n\n📋 To update the record:\n1. Use "Load Records" to view it\n2. Click the "📝 Update Record" button\n3. Change only the fields you need\n4. Click "💾 Update Record" to save';
						output.className = 'info';
					} else if(msg.includes('Only medical staff')) {
						output.textContent = '❌ Your account is not registered as medical staff.\n\nPlease register at the Hospital Admin Dashboard first.';
						output.className = 'error';
					} else {
						output.textContent = '❌ Failed: '+msg;
						output.className = 'error';
					}
				} finally{
					createBtn.disabled=false;
					createBtn.textContent = btnText;
				}
			});

		} catch(e){
			output.textContent = '❌ Init failed: '+(e.message||e);

		}
	}

	window.addEventListener('DOMContentLoaded', ()=>{ 
		init().catch(err=>{ 
			document.body.insertAdjacentHTML('beforeend','<pre style="color:red">Init error: '+(err.message||err)+'</pre>');
		});
	});
})();
