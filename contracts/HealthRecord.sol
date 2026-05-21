// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title HealthRecord
 * @dev Blockchain-based healthcare record management with RBAC
 * @notice Stores document hashes on-chain for tamper detection.
 *         Actual encrypted data lives off-chain in Supabase.
 */
contract HealthRecord {
    address public owner;

    struct Record {
        bytes32 documentHash;
        uint256 timestamp;
        address doctor;
    }

    // Patient address => list of records
    mapping(address => Record[]) private patientRecords;

    // Patient => Doctor => authorized boolean
    mapping(address => mapping(address => bool)) public patientApprovedDoctor;

    // Patient => Emergency Contact address
    mapping(address => address) public emergencyContacts;

    // Doctor address => verified boolean (set by contract owner)
    mapping(address => bool) public verifiedDoctors;

    // Patient => list of authorized doctor addresses (for enumeration)
    mapping(address => address[]) private patientDoctorList;

    // Events for audit trail
    event RecordAdded(
        address indexed patient,
        bytes32 documentHash,
        address indexed doctor,
        uint256 timestamp
    );
    event AccessGranted(address indexed patient, address indexed doctor);
    event AccessRevoked(address indexed patient, address indexed doctor);
    event EmergencyContactSet(address indexed patient, address indexed contact);
    event EmergencyAccessRequested(address indexed patient, address indexed requester);
    event DoctorVerified(address indexed doctor);
    event DoctorUnverified(address indexed doctor);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only contract owner");
        _;
    }

    modifier onlyVerifiedDoctor() {
        require(verifiedDoctors[msg.sender], "Not a verified doctor");
        _;
    }

    modifier onlyAuthorized(address _patient) {
        require(
            msg.sender == _patient ||
                patientApprovedDoctor[_patient][msg.sender],
            "Access Denied: Not authorized by patient"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Owner verifies a doctor address
     */
    function verifyDoctor(address _doctor) external onlyOwner {
        verifiedDoctors[_doctor] = true;
        emit DoctorVerified(_doctor);
    }

    /**
     * @dev Owner removes doctor verification
     */
    function unverifyDoctor(address _doctor) external onlyOwner {
        verifiedDoctors[_doctor] = false;
        emit DoctorUnverified(_doctor);
    }

    /**
     * @dev Patient grants a doctor access to add records
     */
    function grantAccess(address _doctor) external {
        require(!patientApprovedDoctor[msg.sender][_doctor], "Already authorized");
        patientApprovedDoctor[msg.sender][_doctor] = true;
        patientDoctorList[msg.sender].push(_doctor);
        emit AccessGranted(msg.sender, _doctor);
    }

    /**
     * @dev Patient revokes a doctor's access
     */
    function revokeAccess(address _doctor) external {
        require(patientApprovedDoctor[msg.sender][_doctor], "Not authorized");
        patientApprovedDoctor[msg.sender][_doctor] = false;

        // Remove from list
        address[] storage doctors = patientDoctorList[msg.sender];
        for (uint256 i = 0; i < doctors.length; i++) {
            if (doctors[i] == _doctor) {
                doctors[i] = doctors[doctors.length - 1];
                doctors.pop();
                break;
            }
        }
        emit AccessRevoked(msg.sender, _doctor);
    }

    /**
     * @dev Patient sets an emergency contact
     */
    function setEmergencyContact(address _contact) external {
        emergencyContacts[msg.sender] = _contact;
        emit EmergencyContactSet(msg.sender, _contact);
    }

    /**
     * @dev Emergency contact or verified doctor can request emergency access
     * In a production environment, this would involve a time-lock or DAO approval.
     * Here we implement a direct bypass for demo purposes.
     */
    function requestEmergencyAccess(address _patient) external {
        require(
            msg.sender == emergencyContacts[_patient] || verifiedDoctors[msg.sender],
            "Not authorized for emergency access"
        );
        require(!patientApprovedDoctor[_patient][msg.sender], "Already authorized");
        
        patientApprovedDoctor[_patient][msg.sender] = true;
        patientDoctorList[_patient].push(msg.sender);
        emit EmergencyAccessRequested(_patient, msg.sender);
    }

    /**
     * @dev Doctor adds a record hash for an authorized patient
     */
    function addRecord(
        address _patient,
        bytes32 _documentHash
    ) external onlyVerifiedDoctor onlyAuthorized(_patient) {
        patientRecords[_patient].push(
            Record({
                documentHash: _documentHash,
                timestamp: block.timestamp,
                doctor: msg.sender
            })
        );
        emit RecordAdded(_patient, _documentHash, msg.sender, block.timestamp);
    }

    /**
     * @dev Returns all records for a patient (only patient or authorized doctor)
     */
    function getRecords(
        address _patient
    ) external view onlyAuthorized(_patient) returns (Record[] memory) {
        return patientRecords[_patient];
    }

    /**
     * @dev Returns the number of records for a patient
     */
    function getRecordCount(address _patient) external view returns (uint256) {
        return patientRecords[_patient].length;
    }

    /**
     * @dev Check if a doctor is authorized by a patient
     */
    function isAuthorized(
        address _patient,
        address _doctor
    ) external view returns (bool) {
        return patientApprovedDoctor[_patient][_doctor];
    }

    /**
     * @dev Get list of authorized doctors for a patient
     */
    function getAuthorizedDoctors(
        address _patient
    ) external view returns (address[] memory) {
        return patientDoctorList[_patient];
    }

    /**
     * @dev Check if an address is a verified doctor
     */
    function isDoctorVerified(address _doctor) external view returns (bool) {
        return verifiedDoctors[_doctor];
    }

    /**
     * @dev Transfer contract ownership
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Invalid address");
        owner = _newOwner;
    }
}
