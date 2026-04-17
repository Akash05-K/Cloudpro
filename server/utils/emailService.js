const nodemailer = require('nodemailer');

/**
 * Email Service
 * Sends notification emails using Gmail SMTP (free).
 * Requires Gmail App Password (not regular password).
 * 
 * Setup: Enable 2FA on Gmail → Generate App Password
 * https://myaccount.google.com/apppasswords
 */

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password
    },
  });
};

/**
 * Send an email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML body content
 */
const sendEmail = async (to, subject, html) => {
  // Skip if email is not configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`📧 Email skipped (not configured): ${subject} → ${to}`);
    return;
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"CloudPro" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`✅ Email sent: ${subject} → ${to}`);
  } catch (error) {
    console.error(`❌ Email failed: ${error.message}`);
    // Don't throw - email failure should not break the app
  }
};

// ─── Email Templates ───────────────────────────────────────

/**
 * Welcome email when a new user is added to a tenant
 */
const sendWelcomeEmail = async (userEmail, userName, tenantName, tempPassword) => {
  const subject = `🎉 Welcome to ${tenantName} on CloudPro!`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e27; color: #f0f0f5; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #d4a843, #f5c542); padding: 30px; text-align: center;">
        <h1 style="margin: 0; color: #0a0e27; font-size: 28px;">☁ CloudPro</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #2dd4bf; margin-top: 0;">Welcome, ${userName}! 👋</h2>
        <p style="color: #a8adc6; line-height: 1.6;">
          You've been added to <strong style="color: #f5c542;">${tenantName}</strong> on CloudPro.
        </p>
        <div style="background: #131a3d; border: 1px solid rgba(45, 212, 191, 0.12); border-radius: 10px; padding: 20px; margin: 20px 0;">
          <p style="margin: 5px 0; color: #a8adc6;">📧 <strong style="color: #f0f0f5;">Email:</strong> ${userEmail}</p>
          ${tempPassword ? `<p style="margin: 5px 0; color: #a8adc6;">🔑 <strong style="color: #f0f0f5;">Temporary Password:</strong> ${tempPassword}</p>` : ''}
        </div>
        <p style="color: #a8adc6; line-height: 1.6;">
          Log in to start collaborating with your team on projects and tasks.
        </p>
        <p style="color: #6b7194; font-size: 13px; margin-top: 30px;">
          — The CloudPro Team
        </p>
      </div>
    </div>
  `;
  await sendEmail(userEmail, subject, html);
};

/**
 * Notification when a new project is created
 */
const sendNewProjectEmail = async (recipientEmails, projectTitle, createdByName, tenantName) => {
  const subject = `📁 New Project: "${projectTitle}" — ${tenantName}`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e27; color: #f0f0f5; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #2dd4bf, #14b8a6); padding: 25px; text-align: center;">
        <h1 style="margin: 0; color: #0a0e27; font-size: 24px;">📁 New Project Created</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #f5c542; margin-top: 0;">${projectTitle}</h2>
        <p style="color: #a8adc6; line-height: 1.6;">
          <strong style="color: #2dd4bf;">${createdByName}</strong> created a new project in 
          <strong style="color: #f5c542;">${tenantName}</strong>.
        </p>
        <p style="color: #a8adc6; line-height: 1.6;">
          Log in to CloudPro to view the project and start adding tasks.
        </p>
        <p style="color: #6b7194; font-size: 13px; margin-top: 30px;">
          — CloudPro Notifications
        </p>
      </div>
    </div>
  `;

  // Send to all team members
  for (const email of recipientEmails) {
    await sendEmail(email, subject, html);
  }
};

/**
 * Notification when a task is assigned to a user
 */
const sendTaskAssignedEmail = async (assigneeEmail, assigneeName, taskTitle, projectTitle, assignedByName, priority, dueDate) => {
  const priorityColors = { low: '#34d399', medium: '#60a5fa', high: '#fbbf24', urgent: '#f87171' };
  const priorityColor = priorityColors[priority] || '#60a5fa';

  const subject = `📋 Task Assigned: "${taskTitle}"`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e27; color: #f0f0f5; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #d4a843, #f5c542); padding: 25px; text-align: center;">
        <h1 style="margin: 0; color: #0a0e27; font-size: 24px;">📋 New Task Assignment</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #2dd4bf; margin-top: 0;">Hey ${assigneeName}!</h2>
        <p style="color: #a8adc6; line-height: 1.6;">
          <strong style="color: #f5c542;">${assignedByName}</strong> assigned you a new task:
        </p>
        <div style="background: #131a3d; border: 1px solid rgba(45, 212, 191, 0.12); border-radius: 10px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #f0f0f5; margin-top: 0;">${taskTitle}</h3>
          <p style="margin: 8px 0; color: #a8adc6;">📁 Project: <strong style="color: #2dd4bf;">${projectTitle}</strong></p>
          <p style="margin: 8px 0; color: #a8adc6;">🔥 Priority: <strong style="color: ${priorityColor};">${priority.toUpperCase()}</strong></p>
          ${dueDate ? `<p style="margin: 8px 0; color: #a8adc6;">📅 Due: <strong style="color: #f0f0f5;">${new Date(dueDate).toLocaleDateString()}</strong></p>` : ''}
        </div>
        <p style="color: #a8adc6;">Log in to CloudPro to view and start working on this task.</p>
        <p style="color: #6b7194; font-size: 13px; margin-top: 30px;">
          — CloudPro Notifications
        </p>
      </div>
    </div>
  `;
  await sendEmail(assigneeEmail, subject, html);
};

/**
 * Notification to admin when a task status changes to 'done'
 */
const sendTaskCompletedEmail = async (adminEmail, adminName, taskTitle, completedByName, projectTitle) => {
  const subject = `✅ Task Completed: "${taskTitle}"`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e27; color: #f0f0f5; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #34d399, #059669); padding: 25px; text-align: center;">
        <h1 style="margin: 0; color: #0a0e27; font-size: 24px;">✅ Task Completed!</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #2dd4bf; margin-top: 0;">Hey ${adminName}!</h2>
        <p style="color: #a8adc6; line-height: 1.6;">
          A task has been marked as <strong style="color: #34d399;">completed</strong>:
        </p>
        <div style="background: #131a3d; border: 1px solid rgba(45, 212, 191, 0.12); border-radius: 10px; padding: 20px; margin: 20px 0;">
          <h3 style="color: #f0f0f5; margin-top: 0;">${taskTitle}</h3>
          <p style="margin: 8px 0; color: #a8adc6;">📁 Project: <strong style="color: #2dd4bf;">${projectTitle}</strong></p>
          <p style="margin: 8px 0; color: #a8adc6;">👤 Completed by: <strong style="color: #f5c542;">${completedByName}</strong></p>
        </div>
        <p style="color: #a8adc6;">Log in to CloudPro to review.</p>
        <p style="color: #6b7194; font-size: 13px; margin-top: 30px;">
          — CloudPro Notifications
        </p>
      </div>
    </div>
  `;
  await sendEmail(adminEmail, subject, html);
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendNewProjectEmail,
  sendTaskAssignedEmail,
  sendTaskCompletedEmail,
};
