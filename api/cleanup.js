const mongoose = require('mongoose');
const User = require('./models/User');
const Appointment = require('./models/Appointment');
const Invoice = require('./models/Invoice');
const Feedback = require('./models/Feedback');
const Notification = require('./models/Notification');
const Prescription = require('./models/Prescription');
const Message = require('./models/Message');

require('dotenv').config();

const ADMIN_EMAIL = 'rahul950rs@hopes';

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB for cleanup...');

    // 1. Delete all appointments
    const apptCount = await Appointment.deleteMany({});
    console.log(`✔ Deleted ${apptCount.deletedCount} appointments`);

    // 2. Delete all invoices
    const invCount = await Invoice.deleteMany({});
    console.log(`✔ Deleted ${invCount.deletedCount} invoices`);

    // 3. Delete all feedbacks
    const feedCount = await Feedback.deleteMany({});
    console.log(`✔ Deleted ${feedCount.deletedCount} feedbacks`);

    // 4. Delete all notifications
    const noteCount = await Notification.deleteMany({});
    console.log(`✔ Deleted ${noteCount.deletedCount} notifications`);

    // 5. Delete all prescriptions
    const presCount = await Prescription.deleteMany({});
    console.log(`✔ Deleted ${presCount.deletedCount} prescriptions`);

    // 6. Delete all messages (Chat)
    const msgCount = await Message.deleteMany({});
    console.log(`✔ Deleted ${msgCount.deletedCount} messages`);

    // 7. Delete all users EXCEPT the admin
    const userCount = await User.deleteMany({ email: { $ne: ADMIN_EMAIL } });
    console.log(`✔ Deleted ${userCount.deletedCount} users (Doctors, Patients, and other Admins)`);

    console.log('\n--- Cleanup Complete! ---');
    console.log(`Admin account [${ADMIN_EMAIL}] has been preserved.`);
    process.exit(0);
  })
  .catch(err => {
    console.error('Cleanup failed:', err);
    process.exit(1);
  });
