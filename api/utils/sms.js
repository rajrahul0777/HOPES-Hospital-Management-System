/**
 * SMS/WhatsApp Utility
 * This currently logs to console as a mock.
 * You can integrate Twilio, Msg91, or any SMS gateway here.
 */
const sendSMS = async (phoneNumber, message) => {
  try {
    if (!phoneNumber || phoneNumber === 'N/A') {
      console.log('⚠️ No phone number provided for SMS notification.');
      return;
    }

    console.log(`[MOCK SMS] To: ${phoneNumber} | Message: ${message}`);

    // Example Twilio integration (commented out):

    const client = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber
    });

    // Alternatively, you could use a WhatsApp API service here.
  } catch (error) {
    console.error('❌ SMS failed:', error.message);
  }
};

module.exports = sendSMS;
