import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';

export interface DonationReceiptData {
  receiptNumber: string;
  date: Date;
  donorName: string;
  donorEmail: string;
  donorPhone?: string | null;
  amount: number;
  currency: string;
  projectName?: string | null;
  gatewayPaymentId?: string | null;
}

@Injectable()
export class PdfService {
  async generateDonationReceipt(
    data: DonationReceiptData,
    outputPath: string,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Ensure directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // A4 is 595.28 x 841.89 points
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const writeStream = fs.createWriteStream(outputPath);

      doc.pipe(writeStream);

      // --- Header / Logo Section ---
      const logoPath = path.join(
        process.cwd(),
        'assets',
        'logos',
        'vbgs_ledger_notext.png',
      );
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, 262, 20, { width: 70 });
        doc.y = 100;
      }

      doc
        .fillColor('#0E1729') // Navy
        .font('Helvetica-Bold')
        .fontSize(22)
        .text('VBGS Charitable Trust', { align: 'center' });

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#64748B') // Slate
        .text('Email: vbgssupport@gmail.com | Web: www.vbgsfoundation.org', {
          align: 'center',
        })
        .moveDown(1.5);

      // Decorative Line
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .strokeColor('#E2E8F0') // Light gray
        .lineWidth(1)
        .stroke()
        .moveDown(2);

      // --- Receipt Title ---
      doc
        .fillColor('#0E1729')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('DONATION RECEIPT', {
          align: 'center',
        })
        .moveDown(1.5);

      const gridY = doc.y;
      doc.fontSize(9.5);

      // Left Column
      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .text('Receipt Number:', 50, gridY);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text(data.receiptNumber, 135, gridY);

      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .text('Date of Issue:', 50, gridY + 32);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text(
          data.date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
          135,
          gridY + 32,
        );

      // Right Column
      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .text('80G Reg No:', 290, gridY);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text('CIT(EXEMPT)/80G/GNT/2022-23/A/99124', 370, gridY);

      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .text('Payment Mode:', 290, gridY + 32);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text(
          data.gatewayPaymentId
            ? `Razorpay (${data.gatewayPaymentId})`
            : 'Razorpay Verified',
          370,
          gridY + 32,
        );

      doc.y = gridY + 64;
      doc.moveDown(1.5);

      // Divider
      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .strokeColor('#E2E8F0')
        .lineWidth(1)
        .stroke()
        .moveDown(1.5);

      // --- Donor Information Block ---
      const donorY = doc.y;
      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .fontSize(10.5)
        .text('Received with thanks from:', 50, donorY);

      doc.fontSize(9.5);

      // Name Row
      doc
        .font('Helvetica-Bold')
        .fillColor('#64748B')
        .text('Donor Name:', 50, donorY + 22);
      doc
        .font('Helvetica-Bold')
        .fillColor('#0E1729')
        .text(data.donorName, 140, donorY + 22);

      // Email Row
      doc
        .font('Helvetica-Bold')
        .fillColor('#64748B')
        .text('Email Address:', 50, donorY + 38);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text(data.donorEmail, 140, donorY + 38);

      // Phone Row
      doc
        .font('Helvetica-Bold')
        .fillColor('#64748B')
        .text('Phone Number:', 50, donorY + 54);
      doc
        .font('Helvetica')
        .fillColor('#334155')
        .text(data.donorPhone || 'N/A', 140, donorY + 54);

      doc.y = donorY + 62;
      doc.moveDown(1.8);

      // --- Contribution Details Table ---
      const tableY = doc.y;
      const headerHeight = 24;
      const rowHeight = 36;
      const totalHeight = 28;
      const tableHeight = headerHeight + rowHeight + totalHeight;

      // Draw background fills
      // 1. Header background
      doc.rect(50, tableY, 495, headerHeight).fillColor('#F8FAFC').fill();

      // 2. Total row background
      doc
        .rect(50, tableY + headerHeight + rowHeight, 495, totalHeight)
        .fillColor('#F1F5F9')
        .fill();

      // Draw table borders (Outer box)
      doc
        .rect(50, tableY, 495, tableHeight)
        .strokeColor('#CBD5E1')
        .lineWidth(1)
        .stroke();

      // Draw horizontal divider lines
      // 1. Header divider
      doc
        .moveTo(50, tableY + headerHeight)
        .lineTo(545, tableY + headerHeight)
        .strokeColor('#CBD5E1')
        .stroke();

      // 2. Row divider
      doc
        .moveTo(50, tableY + headerHeight + rowHeight)
        .lineTo(545, tableY + headerHeight + rowHeight)
        .strokeColor('#CBD5E1')
        .stroke();

      // Draw vertical column divider line (separating cause and amount)
      doc
        .moveTo(430, tableY)
        .lineTo(430, tableY + tableHeight)
        .strokeColor('#CBD5E1')
        .stroke();

      // Header Labels
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155');
      doc.text('Contribution Description / Allocated Cause', 65, tableY + 8);
      doc.text('Amount (INR)', 435, tableY + 8, { width: 95, align: 'right' });

      // Table Data Row
      const rowY = tableY + headerHeight;
      doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
      doc.text(
        data.projectName || 'General Pool (VBGS Outreach Initiatives)',
        65,
        rowY + 12,
        { width: 350 },
      );

      // Format currency
      let formattedAmount = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: data.currency,
        maximumFractionDigits: 2,
      }).format(data.amount);

      // Replace the Unicode Rupee symbol with 'Rs. ' to prevent core PDF font glitches
      formattedAmount = formattedAmount.replace('₹', 'Rs. ');

      doc.font('Helvetica-Bold').fillColor('#0E1729');
      doc.text(formattedAmount, 435, rowY + 12, { width: 95, align: 'right' });

      // Total Row
      const totalY = rowY + rowHeight;
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0E1729');
      doc.text('Total Amount Received', 65, totalY + 9);
      doc.text(formattedAmount, 435, totalY + 9, { width: 95, align: 'right' });

      doc.y = totalY + totalHeight;
      doc.moveDown(1.8);

      // --- Footer / Signatures ---
      const sigY = doc.y + 15;

      doc
        .fillColor('#94A3B8')
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          'This is a computer-generated receipt and does not require a physical signature.',
          50,
          sigY,
        );

      doc
        .fillColor('#0E1729')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('For VBGS Charitable Trust', 380, sigY);

      doc.end();

      writeStream.on('finish', () => {
        resolve();
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    });
  }
}
