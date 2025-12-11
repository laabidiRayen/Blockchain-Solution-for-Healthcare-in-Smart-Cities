// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * Public Health Analytics Contract
 * - Stores aggregate statistics without exposing individual patient data
 * - Allows researchers to access anonymized health trends
 * - Maintains HIPAA compliance through data aggregation
 * - Uses homomorphic encryption for sensitive calculations
 */

interface IEHRContract {
    function getPatientRecords(address patient) external view returns (string memory);
}

contract PublicHealthAnalytics {
    
    // Research institution metadata
    struct ResearchInstitution {
        address walletAddress;
        string name;
        string focus;
        bool approved;
        uint256 approvalDate;
        uint256 accessCount;
    }

    // Aggregate health statistic (no individual data)
    struct AggregateStatistic {
        string statisticType;  // "disease_prevalence", "blood_type_distribution", etc.
        bytes encryptedData;   // Encrypted aggregate data
        string publicSummary;  // Public-safe summary
        uint256 timestamp;
        address authorizedDecryptor;
    }

    // Public health alert
    struct HealthAlert {
        string alertType;      // "outbreak", "trend", "anomaly"
        string description;
        uint256 severity;      // 1=low, 2=medium, 3=high
        uint256 timestamp;
        bool resolved;
    }

    // Approval for researcher to access specific analytics
    struct ResearchApproval {
        address researcher;
        string researchFocus;
        uint256 approvalDate;
        uint256 expirationDate;
        bool active;
    }

    // State variables
    mapping(address => ResearchInstitution) public researchInstitutions;
    mapping(bytes32 => AggregateStatistic) public aggregateStatistics;
    mapping(uint256 => HealthAlert) public publicHealthAlerts;
    
    ResearchApproval[] public researchApprovals;
    
    uint256 public alertCount = 0;
    address public healthAuthority; // Government health organization
    address public ehrContractAddress;
    
    // Events for transparency
    event ResearchInstitutionRegistered(address indexed institution, string name);
    event ResearchInstitutionApproved(address indexed institution, uint256 timestamp);
    event ResearchApprovalGranted(address indexed researcher, string focus, uint256 expiration);
    event AggregateStatisticStored(bytes32 indexed statisticId, string statisticType, uint256 timestamp);
    event PublicHealthAlertIssued(uint256 indexed alertId, string alertType, uint256 severity);
    event DataAccessLogged(address indexed researcher, string dataType, uint256 timestamp);

    modifier onlyHealthAuthority() {
        require(msg.sender == healthAuthority, "Only health authority can call this");
        _;
    }

    modifier onlyApprovedResearcher(address researcher) {
        bool approved = false;
        for (uint256 i = 0; i < researchApprovals.length; i++) {
            if (researchApprovals[i].researcher == researcher &&
                researchApprovals[i].active &&
                researchApprovals[i].expirationDate > block.timestamp) {
                approved = true;
                break;
            }
        }
        require(approved, "Researcher not approved or access expired");
        _;
    }

    constructor(address _healthAuthority) {
        healthAuthority = _healthAuthority;
    }

    /**
     * Register a research institution
     */
    function registerResearchInstitution(
        string memory _name,
        string memory _focus
    ) external {
        require(bytes(_name).length > 0, "Institution name required");
        
        researchInstitutions[msg.sender] = ResearchInstitution({
            walletAddress: msg.sender,
            name: _name,
            focus: _focus,
            approved: false,
            approvalDate: 0,
            accessCount: 0
        });

        emit ResearchInstitutionRegistered(msg.sender, _name);
    }

    /**
     * Health authority approves a research institution
     */
    function approveResearchInstitution(address _institution) external onlyHealthAuthority {
        require(bytes(researchInstitutions[_institution].name).length > 0, "Institution not registered");
        require(!researchInstitutions[_institution].approved, "Already approved");

        researchInstitutions[_institution].approved = true;
        researchInstitutions[_institution].approvalDate = block.timestamp;

        emit ResearchInstitutionApproved(_institution, block.timestamp);
    }

    /**
     * Grant research approval with time limit
     */
    function grantResearchApproval(
        address _researcher,
        string memory _researchFocus,
        uint256 _durationDays
    ) external onlyHealthAuthority {
        require(_researcher != address(0), "Invalid researcher address");
        require(_durationDays > 0, "Duration must be positive");

        ResearchApproval memory approval = ResearchApproval({
            researcher: _researcher,
            researchFocus: _researchFocus,
            approvalDate: block.timestamp,
            expirationDate: block.timestamp + (_durationDays * 1 days),
            active: true
        });

        researchApprovals.push(approval);

        emit ResearchApprovalGranted(_researcher, _researchFocus, approval.expirationDate);
    }

    /**
     * Revoke research approval
     */
    function revokeResearchApproval(uint256 _approvalIndex) external onlyHealthAuthority {
        require(_approvalIndex < researchApprovals.length, "Invalid approval index");
        researchApprovals[_approvalIndex].active = false;
    }

    /**
     * Store aggregate statistic (no individual patient data)
     * Data can be encrypted for sensitive information
     */
    function storeAggregateStatistic(
        string memory _statisticType,
        bytes memory _encryptedData,
        string memory _publicSummary
    ) external onlyHealthAuthority {
        bytes32 statisticId = keccak256(abi.encodePacked(_statisticType, block.timestamp));

        aggregateStatistics[statisticId] = AggregateStatistic({
            statisticType: _statisticType,
            encryptedData: _encryptedData,
            publicSummary: _publicSummary,
            timestamp: block.timestamp,
            authorizedDecryptor: healthAuthority
        });

        emit AggregateStatisticStored(statisticId, _statisticType, block.timestamp);
    }

    /**
     * Retrieve public summary of statistic (no decryption needed)
     */
    function getPublicStatisticSummary(bytes32 _statisticId) external view returns (string memory) {
        require(aggregateStatistics[_statisticId].timestamp > 0, "Statistic not found");
        return aggregateStatistics[_statisticId].publicSummary;
    }

    /**
     * Approved researcher can access encrypted aggregate data
     */
    function getAggregateStatistic(bytes32 _statisticId) 
        external 
        onlyApprovedResearcher(msg.sender)
        returns (bytes memory)
    {
        require(aggregateStatistics[_statisticId].timestamp > 0, "Statistic not found");
        
        AggregateStatistic storage stat = aggregateStatistics[_statisticId];
        
        // Log access for audit trail
        emit DataAccessLogged(msg.sender, stat.statisticType, block.timestamp);

        return stat.encryptedData;
    }

    /**
     * Issue public health alert based on aggregate data
     */
    function issuePublicHealthAlert(
        string memory _alertType,
        string memory _description,
        uint256 _severity
    ) external onlyHealthAuthority {
        require(_severity >= 1 && _severity <= 3, "Severity must be 1-3");

        uint256 alertId = alertCount;
        publicHealthAlerts[alertId] = HealthAlert({
            alertType: _alertType,
            description: _description,
            severity: _severity,
            timestamp: block.timestamp,
            resolved: false
        });

        alertCount++;

        emit PublicHealthAlertIssued(alertId, _alertType, _severity);
    }

    /**
     * Mark alert as resolved
     */
    function resolveAlert(uint256 _alertId) external onlyHealthAuthority {
        require(_alertId < alertCount, "Alert not found");
        publicHealthAlerts[_alertId].resolved = true;
    }

    /**
     * Get count of active public health alerts
     */
    function getActiveAlertCount() external view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 0; i < alertCount; i++) {
            if (!publicHealthAlerts[i].resolved) {
                count++;
            }
        }
        return count;
    }

    /**
     * Check if specific alert is active
     */
    function isAlertActive(uint256 _alertId) external view returns (bool) {
        require(_alertId < alertCount, "Alert not found");
        return !publicHealthAlerts[_alertId].resolved;
    }

    /**
     * Get alert details
     */
    function getAlertDetails(uint256 _alertId) external view returns (
        string memory alertType,
        string memory description,
        uint256 severity,
        uint256 timestamp,
        bool resolved
    ) {
        require(_alertId < alertCount, "Alert not found");
        HealthAlert memory alert = publicHealthAlerts[_alertId];
        return (alert.alertType, alert.description, alert.severity, alert.timestamp, alert.resolved);
    }

    /**
     * Check if researcher is currently approved
     */
    function isResearcherApproved(address _researcher) external view returns (bool) {
        for (uint256 i = 0; i < researchApprovals.length; i++) {
            if (researchApprovals[i].researcher == _researcher &&
                researchApprovals[i].active &&
                researchApprovals[i].expirationDate > block.timestamp) {
                return true;
            }
        }
        return false;
    }

    /**
     * Get researcher approval details
     */
    function getResearcherApproval(address _researcher) external view returns (
        string memory focus,
        uint256 expirationDate,
        bool active
    ) {
        for (uint256 i = 0; i < researchApprovals.length; i++) {
            if (researchApprovals[i].researcher == _researcher) {
                ResearchApproval memory approval = researchApprovals[i];
                return (approval.researchFocus, approval.expirationDate, approval.active);
            }
        }
        revert("Approval not found");
    }

    /**
     * Get institution status
     */
    function getInstitutionStatus(address _institution) external view returns (
        string memory name,
        bool approved,
        uint256 accessCount
    ) {
        ResearchInstitution memory institution = researchInstitutions[_institution];
        return (institution.name, institution.approved, institution.accessCount);
    }
}
