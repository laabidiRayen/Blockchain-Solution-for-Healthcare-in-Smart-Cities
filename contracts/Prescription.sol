// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Prescription {
    struct Rx {
        uint256 id;
        address patient;
        address prescriber;
        string medication;
        string dosage;
        uint256 timestamp;
        bool dispensed;
    }

    uint256 public nextId = 1;
    mapping(uint256 => Rx) public prescriptions;
    mapping(address => uint256[]) public patientPrescriptions;

    event PrescriptionCreated(uint256 indexed id, address indexed patient, address indexed prescriber);
    event PrescriptionDispensed(uint256 indexed id, address indexed pharmacy);

    function createPrescription(address _patient, string calldata _medication, string calldata _dosage) external returns (uint256) {
        uint256 id = nextId++;
        prescriptions[id] = Rx({id:id, patient:_patient, prescriber: msg.sender, medication:_medication, dosage:_dosage, timestamp:block.timestamp, dispensed:false});
        patientPrescriptions[_patient].push(id);
        emit PrescriptionCreated(id, _patient, msg.sender);
        return id;
    }

    function markDispensed(uint256 _id) external {
        prescriptions[_id].dispensed = true;
        emit PrescriptionDispensed(_id, msg.sender);
    }
}
