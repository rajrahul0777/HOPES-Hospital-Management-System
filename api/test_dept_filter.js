const mongoose = require('mongoose');
const User = require('./models/User');
const Appointment = require('./models/Appointment');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const patient = await User.findOne({ email: 'rahul@hopes.hospital' });
    const doctor  = await User.findOne({ email: 'sanjay.kapoor@hopes.hospital' }); // Neurology

    if (patient && doctor) {
      await Appointment.create({
        patient: patient._id,
        doctor: doctor._id,
        department: 'Neurology',
        date: new Date(),
        time: '11:00 AM',
        status: 'Pending',
        reason: 'Nerve pain'
      });
      console.log('✔ Neurology appointment created');
    }
    process.exit(0);
  });
