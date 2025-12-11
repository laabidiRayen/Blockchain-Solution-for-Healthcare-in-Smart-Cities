// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Minimal interface to the IdentityRegistry to check roles
interface IIdentityRegistry {
    function getIdentity(address _account) external view returns (address account, string memory name, string memory role, bool exists);
    function identities(address _account) external view returns (address account, string memory name, string memory role, bool exists);
}

contract EHR {
    struct Record {
        uint256 id;
        address patient;
        address author; // doctor or medical staff
        string data; // JSON data stored directly
        uint256 timestamp;
    }

    uint256 public nextId = 1;
    mapping(uint256 => Record) public records;
    mapping(address => uint256) public patientRecord; // ONE record per patient address

    event EHRCreated(uint256 indexed id, address indexed patient, address indexed author);
    event EHRUpdated(uint256 indexed id, address indexed patient, address indexed updater, uint256 timestamp);
    

    IIdentityRegistry public identityRegistry;

    constructor(address _identityRegistry) {
        identityRegistry = IIdentityRegistry(_identityRegistry);
    }

    function createRecord(address _patient, string calldata _data) external returns (uint256) {
        // Only accounts registered as medical staff may create records
        (, , string memory role, ) = identityRegistry.identities(msg.sender);
        bytes32 r = keccak256(bytes(role));
        require(r == keccak256(bytes("medical")) || r == keccak256(bytes("medical_staff")), "Only medical staff can create records");

        // Check if patient already has a record - reject if exists
        uint256 existingRecordId = patientRecord[_patient];
        require(existingRecordId == 0, "Record already exists for this patient. Load it first to update.");

        // Create new record
        uint256 recordId = nextId++;
        records[recordId] = Record({id: recordId, patient: _patient, author: msg.sender, data: _data, timestamp: block.timestamp});
        patientRecord[_patient] = recordId;
        emit EHRCreated(recordId, _patient, msg.sender);
        
        return recordId;
    }

    // Allow doctors and medical staff to update an existing record's data
    function updateRecord(uint256 _id, string calldata _newData) external {
        require(_id > 0 && _id < nextId, "Invalid record id");
        (, , string memory role, ) = identityRegistry.identities(msg.sender);
        bytes32 r = keccak256(bytes(role));
        require(r == keccak256(bytes("medical")) || r == keccak256(bytes("medical_staff")) || r == keccak256(bytes("doctor")), "Not authorized to update");

        Record storage rec = records[_id];
        rec.data = _newData;
        emit EHRUpdated(_id, rec.patient, msg.sender, block.timestamp);
    }

    // Get the patient's record ID
    function getPatientRecords(address _patient) external view returns (uint256[] memory) {
        uint256[] memory result = new uint256[](1);
        uint256 recordId = patientRecord[_patient];
        
        if (recordId != 0) {
            result[0] = recordId;
        } else {
            // Return empty array if no record
            result = new uint256[](0);
        }
        return result;
    }
}
