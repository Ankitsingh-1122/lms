import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export async function generateCertificatePDF(certificate, verifyBaseUrl) {
  const verifyUrl = `${verifyBaseUrl}/verify/${certificate.certificateId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 110,
    color: { dark: '#1e1b4b', light: '#ffffff' },
  });
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width;
    const h = doc.page.height;

    // Background & double border
    doc.rect(0, 0, w, h).fill('#f8fafc');
    doc.rect(22, 22, w - 44, h - 44).lineWidth(3).stroke('#4f46e5');
    doc.rect(32, 32, w - 64, h - 64).lineWidth(1).stroke('#c7d2fe');

    // Header
    doc.fillColor('#4f46e5').fontSize(13).font('Helvetica-Bold').text('SMARTLMS VERIFIED CREDENTIAL', 0, 62, {
      align: 'center',
      characterSpacing: 3,
    });

    doc.fillColor('#0f172a').fontSize(34).font('Helvetica-Bold').text('Certificate of Completion', 0, 95, {
      align: 'center',
    });

    doc.fillColor('#64748b').fontSize(14).font('Helvetica').text('This certifies that', 0, 160, {
      align: 'center',
    });

    // Student name
    doc.fillColor('#1e1b4b').fontSize(30).font('Helvetica-Bold').text(certificate.studentName, 0, 192, {
      align: 'center',
    });

    doc.moveTo(w / 2 - 170, 232).lineTo(w / 2 + 170, 232).lineWidth(1.2).stroke('#cbd5e1');

    doc.fillColor('#475569').fontSize(14).font('Helvetica').text('has successfully completed all modules and assessments for', 0, 250, {
      align: 'center',
    });

    doc.fillColor('#0f172a').fontSize(22).font('Helvetica-Bold').text(certificate.courseTitle, 70, 282, {
      align: 'center',
      width: w - 140,
    });

    doc
      .fillColor('#475569')
      .fontSize(12)
      .font('Helvetica')
      .text(
        `Final Assessment Score: ${certificate.finalScore}%   •   Issued on ${new Date(certificate.issuedAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })}`,
        0,
        345,
        { align: 'center' }
      );

    // Footer Left: Instructor signature
    doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text(certificate.instructorName, 85, 435);
    doc.moveTo(85, 455).lineTo(275, 455).lineWidth(1).stroke('#94a3b8');
    doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('Lead Course Instructor', 85, 462);

    // Footer Center: Verification ID
    doc.fillColor('#334155').fontSize(10).font('Helvetica-Bold').text('VERIFICATION ID', 0, 430, { align: 'center' });
    doc.fillColor('#4f46e5').fontSize(12).font('Helvetica-Bold').text(certificate.certificateId, 0, 446, { align: 'center' });
    doc.fillColor('#64748b').fontSize(9).font('Helvetica').text(verifyUrl, 0, 464, { align: 'center' });

    // Footer Right: QR Code
    doc.image(qrBuffer, w - 165, 395, { width: 85, height: 85 });
    doc.fillColor('#64748b').fontSize(8).font('Helvetica').text('Scan to verify', w - 165, 485, {
      width: 85,
      align: 'center',
    });

    doc.end();
  });
}

export function generateSampleReferencePDF() {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#4f46e5').fontSize(20).font('Helvetica-Bold').text('SmartLMS Reference Architecture Guide');
    doc.moveDown(0.5);
    doc.fillColor('#475569').fontSize(11).font('Helvetica').text('Production MERN Security, Validation & Indexing Checklist');
    doc.moveDown(1.5);

    const sections = [
      ['1. Authentication & Token Rotation', 'Use short-lived 15m access tokens and 7d HTTP-only SameSite cookies for refresh tokens. Hash refresh tokens with SHA-256 in MongoDB so logout and rotation invalidate compromised sessions.'],
      ['2. Request Validation with Zod', 'Validate req.body, req.query, and req.params at route boundaries before running Mongoose queries.'],
      ['3. Database Indexing', 'Index foreign keys (course, student, instructor) and use unique compound indexes on { student, course } for enrollments, progress, and reviews.'],
      ['4. Real-Time Socket.IO Isolation', 'Authenticate Socket.IO handshakes or scope rooms strictly to lesson:<id> and user:<id>.'],
    ];

    for (const [heading, body] of sections) {
      doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold').text(heading);
      doc.moveDown(0.3);
      doc.fillColor('#334155').fontSize(11).font('Helvetica').text(body, { lineGap: 4 });
      doc.moveDown(1);
    }

    doc.end();
  });
}
