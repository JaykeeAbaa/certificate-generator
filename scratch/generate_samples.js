const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const sampleCertDir = path.join(projectRoot, 'sample_certificates');
const csvFile = path.join(projectRoot, 'sample_participants.csv');

// Ensure sample certificates folder exists
if (!fs.existsSync(sampleCertDir)) {
  fs.mkdirSync(sampleCertDir, { recursive: true });
}

// Generate simple mock PDF files (minimally valid PDF header structure to satisfy extensions)
const mockPdfContent = '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>\nendobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000056 00000 n\n0000000111 00000 n\ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n180\n%%EOF';

const participants = [
  'Juan Dela Cruz',
  'Maria Clara Santos',
  'John Smith',
  'Jane Doe'
];

// Write sample PDF files
participants.forEach(name => {
  const filePath = path.join(sampleCertDir, `${name}.pdf`);
  fs.writeFileSync(filePath, mockPdfContent);
  console.log(`Created mock certificate: ${filePath}`);
});

// Create one unmatched certificate to test fuzzy matching and unmatched alerts
fs.writeFileSync(path.join(sampleCertDir, 'Unmatched Cert Officer.pdf'), mockPdfContent);
console.log('Created mock unmatched certificate.');

// Write sample CSV
const csvContent = `fullname,email,training_name
Juan Dela Cruz,juan.delacruz@example.com,Information Security and Cyber Literacy Seminar
Maria Clara Santos,maria.clara@example.com,Information Security and Cyber Literacy Seminar
John Smith,john.smith@example.com,Information Security and Cyber Literacy Seminar
Jane Doe,jane.doe@example.com,Information Security and Cyber Literacy Seminar
Unregistered Participant,unregistered@example.com,Information Security and Cyber Literacy Seminar
`;

fs.writeFileSync(csvFile, csvContent, 'utf8');
console.log(`Created sample CSV file: ${csvFile}`);

console.log('Sample generation completed successfully!');
