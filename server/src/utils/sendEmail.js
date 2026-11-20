const nodemailer = require('nodemailer');

/**
 * Sends an email using Nodemailer.
 * In development, if SMTP is not configured, logs the message and preview link cleanly to console.
 * @param {Object} options - { to, subject, text, html }
 */
const sendEmail = async (options) => {
  const isConfigured = process.env.SMTP_HOST && process.env.SMTP_USER;

  if (!isConfigured || process.env.NODE_ENV === 'development') {
    console.log('\n📧 [DEVELOPMENT EMAIL DISPATCH]');
    console.log(`To:      ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Content:\n${options.text || options.html}\n`);
    return true;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || '"RentEasy Support" <support@renteasy.in>',
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`📧 Email delivered: ${info.messageId}`);
  return info;
};

module.exports = sendEmail;
