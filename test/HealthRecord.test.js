const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HealthRecord Contract", function () {
  let HealthRecord;
  let healthRecord;
  let owner;
  let doctor;
  let patient;
  let other;

  beforeEach(async function () {
    [owner, doctor, patient, other] = await ethers.getSigners();
    HealthRecord = await ethers.getContractFactory("HealthRecord");
    healthRecord = await HealthRecord.deploy();
  });

  describe("Doctor Verification", function () {
    it("Should allow owner to verify a doctor", async function () {
      await healthRecord.verifyDoctor(doctor.address);
      expect(await healthRecord.verifiedDoctors(doctor.address)).to.equal(true);
    });

    it("Should fail if non-owner tries to verify", async function () {
      await expect(
        healthRecord.connect(doctor).verifyDoctor(other.address)
      ).to.be.revertedWith("Only contract owner");
    });
  });

  describe("Access Control", function () {
    it("Should allow patient to grant access to a doctor", async function () {
      await healthRecord.connect(patient).grantAccess(doctor.address);
      expect(await healthRecord.isAuthorized(patient.address, doctor.address)).to.equal(true);
    });

    it("Should allow patient to revoke access", async function () {
      await healthRecord.connect(patient).grantAccess(doctor.address);
      await healthRecord.connect(patient).revokeAccess(doctor.address);
      expect(await healthRecord.isAuthorized(patient.address, doctor.address)).to.equal(false);
    });
  });

  describe("Records", function () {
    const docHash = ethers.id("test-document-hash");

    beforeEach(async function () {
      await healthRecord.verifyDoctor(doctor.address);
      await healthRecord.connect(patient).grantAccess(doctor.address);
    });

    it("Should allow verified & authorized doctor to add a record", async function () {
      await expect(healthRecord.connect(doctor).addRecord(patient.address, docHash))
        .to.emit(healthRecord, "RecordAdded")
        .withArgs(patient.address, docHash, doctor.address, anyValue);
      
      const records = await healthRecord.getRecords(patient.address);
      expect(records.length).to.equal(1);
      expect(records[0].documentHash).to.equal(docHash);
    });

    it("Should fail if doctor is not verified", async function () {
      await healthRecord.unverifyDoctor(doctor.address);
      await expect(
        healthRecord.connect(doctor).addRecord(patient.address, docHash)
      ).to.be.revertedWith("Not a verified doctor");
    });

    it("Should fail if doctor is not authorized by patient", async function () {
      await healthRecord.connect(patient).revokeAccess(doctor.address);
      await expect(
        healthRecord.connect(doctor).addRecord(patient.address, docHash)
      ).to.be.revertedWith("Access Denied: Not authorized by patient");
    });
  });
});

// Helper for anyValue (Hardhat Matchers)
const anyValue = (val) => true;
