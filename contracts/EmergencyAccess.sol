// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract EmergencyAccess {
    
    struct EmergencyContact {
        string name;
        string relationship;
        string phone;
    }
    
    struct EmergencyProfile {
        address patient;
        string bloodType;
        string[] allergies;
        EmergencyContact[] contacts;
        bool isPublic;
        uint256 createdAt;
    }
    
    // Phone registry: phone hash => patient address
    mapping(bytes32 => address) public phoneToPatient;
    
    // Patient address => Emergency Profile
    mapping(address => EmergencyProfile) public emergencyProfiles;
    
    // Emergency responders authorized to access
    mapping(address => bool) public authorizedResponders;
    
    // Access logs for audit trail
    struct AccessLog {
        address responder;
        address patient;
        uint256 timestamp;
    }
    AccessLog[] public accessLogs;
    
    event EmergencyProfileCreated(address indexed patient, string phoneHash);
    event EmergencyProfileUpdated(address indexed patient);
    event EmergencyContactAdded(address indexed patient, string name);
    event EmergencyAccessGranted(address indexed responder, address indexed patient);
    event EmergencyAccessRevoked(address indexed responder, address indexed patient);
    event EmergencyDataAccessed(address indexed responder, address indexed patient, uint256 timestamp);
    event ResponderAuthorized(address indexed responder);
    event ResponderRevoked(address indexed responder);
    
    address public admin;
    
    constructor() {
        admin = msg.sender;
    }
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }
    
    modifier onlyPatient(address _patient) {
        require(msg.sender == _patient, "Only patient can modify their profile");
        _;
    }
    
    // Admin authorizes emergency responders (hospitals, ambulance services, etc)
    function authorizeResponder(address _responder) external onlyAdmin {
        authorizedResponders[_responder] = true;
        emit ResponderAuthorized(_responder);
    }
    
    function revokeResponder(address _responder) external onlyAdmin {
        authorizedResponders[_responder] = false;
        emit ResponderRevoked(_responder);
    }
    
    // Patient creates emergency profile with phone registry
    function createEmergencyProfile(
        string calldata _phone,
        string calldata _bloodType,
        string[] memory _allergies,
        bool _isPublic
    ) external {
        require(bytes(_phone).length > 0, "Phone required");
        require(bytes(_bloodType).length > 0, "Blood type required");
        
        bytes32 phoneHash = keccak256(abi.encodePacked(_phone));
        
        // Register phone number -> patient address
        phoneToPatient[phoneHash] = msg.sender;
        
        // Create emergency profile
        EmergencyProfile storage profile = emergencyProfiles[msg.sender];
        profile.patient = msg.sender;
        profile.bloodType = _bloodType;
        profile.allergies = _allergies;
        profile.isPublic = _isPublic;
        profile.createdAt = block.timestamp;
        
        emit EmergencyProfileCreated(msg.sender, string(abi.encodePacked(_phone)));
    }
    
    // Patient adds emergency contact
    function addEmergencyContact(
        string calldata _name,
        string calldata _relationship,
        string calldata _phone
    ) external {
        require(bytes(_name).length > 0, "Name required");
        require(bytes(_relationship).length > 0, "Relationship required");
        
        EmergencyProfile storage profile = emergencyProfiles[msg.sender];
        require(profile.patient != address(0), "Create emergency profile first");
        
        profile.contacts.push(EmergencyContact({
            name: _name,
            relationship: _relationship,
            phone: _phone
        }));
        
        emit EmergencyContactAdded(msg.sender, _name);
    }
    
    // Patient updates emergency profile
    function updateEmergencyProfile(
        string calldata _bloodType,
        string[] memory _allergies,
        bool _isPublic
    ) external {
        EmergencyProfile storage profile = emergencyProfiles[msg.sender];
        require(profile.patient != address(0), "Create emergency profile first");
        
        if(bytes(_bloodType).length > 0) {
            profile.bloodType = _bloodType;
        }
        if(_allergies.length > 0) {
            profile.allergies = _allergies;
        }
        profile.isPublic = _isPublic;
        
        emit EmergencyProfileUpdated(msg.sender);
    }
    
    // Emergency responder accesses patient data via phone number
    function accessEmergencyProfileByPhone(string calldata _phone) external returns (EmergencyProfile memory) {
        bytes32 phoneHash = keccak256(abi.encodePacked(_phone));
        address patientAddr = phoneToPatient[phoneHash];
        require(patientAddr != address(0), "Patient not found");
        
        return accessEmergencyProfileByAddress(patientAddr);
    }
    
    // Emergency responder accesses patient data via wallet address
    function accessEmergencyProfileByAddress(address _patient) public returns (EmergencyProfile memory) {
        EmergencyProfile memory profile = emergencyProfiles[_patient];
        require(profile.patient != address(0), "Emergency profile not found");
        
        // Log access for audit trail
        accessLogs.push(AccessLog({
            responder: msg.sender,
            patient: _patient,
            timestamp: block.timestamp
        }));
        
        emit EmergencyDataAccessed(msg.sender, _patient, block.timestamp);
        
        return profile;
    }
    
    // View patient profile (read-only, no logging)
    function getEmergencyProfile(address _patient) external view returns (EmergencyProfile memory) {
        return emergencyProfiles[_patient];
    }
    
    // Check if responder is authorized
    function isResponderAuthorized(address _responder) external view returns (bool) {
        return authorizedResponders[_responder];
    }
    
    // Get access logs for patient (audit trail)
    function getAccessLogs(address _patient) external view returns (AccessLog[] memory) {
        AccessLog[] memory logs = new AccessLog[](accessLogs.length);
        uint256 count = 0;
        
        for(uint256 i = 0; i < accessLogs.length; i++) {
            if(accessLogs[i].patient == _patient) {
                logs[count] = accessLogs[i];
                count++;
            }
        }
        
        // Trim array
        AccessLog[] memory result = new AccessLog[](count);
        for(uint256 i = 0; i < count; i++) {
            result[i] = logs[i];
        }
        return result;
    }
}
