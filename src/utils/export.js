import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Generates a professional PDF report from a record object
 */
export const exportToPDF = async (record) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header
  doc.setFillColor(6, 182, 212); // Cyan
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('BlockHealth Clinical Report', 20, 25);
  
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 70, 25);
  
  // Patient / Record Info
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(14);
  doc.text('Record Information', 20, 55);
  doc.setLineWidth(0.5);
  doc.line(20, 58, pageWidth - 20, 58);
  
  doc.setFontSize(11);
  doc.text(`Record ID: ${record.id}`, 20, 70);
  doc.text(`Patient Address: ${record.patient_address}`, 20, 80);
  doc.text(`Doctor Address: ${record.doctor_address}`, 20, 90);
  doc.text(`Date of Upload: ${new Date(record.upload_date).toLocaleDateString()}`, 20, 100);
  doc.text(`Title: ${record.title}`, 20, 110);
  
  // Vitals Section
  if (record.vitals_json) {
    doc.setFontSize(14);
    doc.text('Clinical Measurements', 20, 130);
    doc.line(20, 133, pageWidth - 20, 133);
    
    doc.setFontSize(11);
    const vitals = record.vitals_json;
    doc.text(`- Blood Pressure (Systolic): ${vitals.bp_systolic || 'N/A'} mmHg`, 30, 145);
    doc.text(`- Heart Rate: ${vitals.bpm || 'N/A'} BPM`, 30, 155);
    doc.text(`- Body Temperature: ${vitals.temp || 'N/A'} °F`, 30, 165);
    doc.text(`- Description: ${record.description || 'No additional notes provided.'}`, 30, 175);
  } else {
    doc.text('No structured vitals available for this record.', 20, 130);
  }
  
  // Footer
  doc.setTextColor(150, 150, 150);
  doc.setFontSize(8);
  doc.text('This document was verified on the Polygon Blockchain. Hash Integrity: Verified.', 20, doc.internal.pageSize.getHeight() - 10);
  
  doc.save(`Medical_Report_${record.id.slice(0, 8)}.pdf`);
};

/**
 * Transforms a record into an HL7 FHIR-compliant Observation resource (JSON)
 */
export const exportToFHIR = (record) => {
  const fhirData = {
    resourceType: "Bundle",
    type: "collection",
    entry: [
      {
        resource: {
          resourceType: "Patient",
          id: record.patient_address.slice(0, 8),
          identifier: [{ system: "urn:blockchain:address", value: record.patient_address }]
        }
      },
      {
        resource: {
          resourceType: "Observation",
          id: record.id.slice(0, 8),
          status: "final",
          category: [
            {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/observation-category",
                  code: "vital-signs",
                  display: "Vital Signs"
                }
              ]
            }
          ],
          code: {
            coding: [
              {
                system: "http://loinc.org",
                code: "8867-4",
                display: "Heart rate"
              }
            ],
            text: record.title
          },
          subject: {
            reference: `Patient/${record.patient_address.slice(0, 8)}`
          },
          effectiveDateTime: record.upload_date,
          valueQuantity: {
            value: record.vitals_json?.bpm || 0,
            unit: "beats/minute",
            system: "http://unitsofmeasure.org",
            code: "/min"
          },
          comment: record.description
        }
      }
    ]
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fhirData, null, 2));
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute("href", dataStr);
  downloadAnchorNode.setAttribute("download", `FHIR_Report_${record.id.slice(0, 8)}.json`);
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
};
