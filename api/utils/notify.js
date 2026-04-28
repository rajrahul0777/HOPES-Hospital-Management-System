const Notification = require('../models/Notification');
const User = require('../models/User');
const sendEmail = require('./email');
const sendSMS = require('./sms');

/**
 * Helper to create a notification for a user.
 * Sends database notification, Email, and SMS.
 */
const createNotification = async ({ user, title, message, type = 'general', link }) => {
  console.log(`🔔 Notification process started for user ${user}`);
  try {
    // 1. Always Save to Database (Internal Notification)
    await Notification.create({ user, title, message, type, link });

    // 2. Fetch User contact info
    const recipient = await User.findById(user).select('email phone name');
    if (!recipient) {
      console.log('⚠️ Recipient not found in database.');
      return;
    }

    // 3. Send Email (Only if email exists)
    if (recipient.email && recipient.email.includes('@')) {
      const emailHtml = `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #1a73e8;">HOPES Hospital Alert</h2>
          <p>Hello <strong>${recipient.name}</strong>,</p>
          <p>${message}</p>
          ${link ? `<a href="http://localhost:5173${link}" style="background: #1a73e8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">View Details</a>` : ''}
          <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
          <p style="font-size: 0.8rem; color: #777;">This is an automated message from HOPES Hospital Management System.</p>
        </div>
      `;
      await sendEmail(recipient.email, title, message, emailHtml);
    } else {
      console.log(`⏭️ Skipping Email for ${recipient.name} (Email missing or invalid)`);
    }

    // 4. Send SMS (Only if phone exists)
    if (recipient.phone && recipient.phone !== 'N/A') {
      const smsMessage = `HOPES Alert: ${title} - ${message}`;
      await sendSMS(recipient.phone, smsMessage);
    } else {
      console.log(`⏭️ Skipping SMS for ${recipient.name} (Phone number missing)`);
    }

  } catch (err) {
    console.error('❌ Notification logic failed:', err.message);
  }
};

module.exports = { createNotification };
