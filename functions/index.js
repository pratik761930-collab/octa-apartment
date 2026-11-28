const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

admin.initializeApp();

const smtpUser = defineSecret('SMTP_USER');
const smtpPass = defineSecret('SMTP_PASS');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

exports.notifyOwnerOnEnquiry = onDocumentCreated(
  {
    document: 'enquiries/{enquiryId}',
    region: 'asia-south1',
    secrets: [smtpUser, smtpPass]
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const db = admin.firestore();
    const configSnap = await db.doc('privateConfig/notifications').get();
    const ownerEmail = configSnap.exists ? configSnap.data().ownerEmail : null;

    if (!ownerEmail) {
      console.warn('No privateConfig/notifications.ownerEmail configured.');
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser.value(),
        pass: smtpPass.value()
      }
    });

    await transporter.sendMail({
      from: `"Apartment Leasing Portal" <${smtpUser.value()}>`,
      to: ownerEmail,
      subject: `New Rental Enquiry: ${data.preferredFlatLabel || 'Apartment'} - ${data.fullName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1C1E1C;">
          <h2 style="border-bottom: 2px solid #B68D40; padding-bottom: 8px;">New Apartment Rental Enquiry</h2>
          <p><strong>Applicant Name:</strong> ${escapeHtml(data.fullName)}</p>
          <p><strong>Mobile:</strong> ${escapeHtml(data.mobile)}</p>
          <p><strong>WhatsApp:</strong> ${escapeHtml(data.whatsapp || 'Not provided')}</p>
          <p><strong>Preferred Flat:</strong> ${escapeHtml(data.preferredFlatLabel)}</p>
          <p><strong>Visit Preference:</strong> ${escapeHtml(data.visitPreference || 'Standard Enquiry')}</p>
          <p><strong>Expected Move-In:</strong> ${escapeHtml(data.moveInDate)}</p>
          <p><strong>Message:</strong><br/>${escapeHtml(data.message || 'No additional message.')}</p>
        </div>
      `
    });
  }
);
