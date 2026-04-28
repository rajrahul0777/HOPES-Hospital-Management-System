const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const doctors = [
  { name: 'Anjali Sharma',  email: 'anjali.sharma@hopes.hospital',  department: 'Cardiology'    },
  { name: 'Sanjay Kapoor',  email: 'sanjay.kapoor@hopes.hospital',  department: 'Neurology'     },
  { name: 'Ravi Gupta',     email: 'ravi.gupta@hopes.hospital',     department: 'Orthopedics'    },
  { name: 'Neha Singh',     email: 'neha.singh@hopes.hospital',     department: 'Dermatology'   },
  { name: 'Mihir Joshi',    email: 'mihir.joshi@hopes.hospital',    department: 'Pediatrics'    },
  { name: 'Priya Nair',     email: 'priya.nair@hopes.hospital',     department: 'General Medicine'},
  { name: 'John Doe',       email: 'doctor@hopes.hospital',         department: 'General Medicine'},
];

const patients = [
  { name: 'Jane Patient',  email: 'patient@hopes.hospital'  },
  { name: 'Rahul Mehta',   email: 'rahul@hopes.hospital'    },
  { name: 'Priya Rawat',   email: 'priya@hopes.hospital'    },
];

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');

    // Admin
    if (!await User.findOne({ email: 'rahul950rs@hopes' })) {
      await User.create({ name: 'Rahul', email: 'rahul950rs@hopes', password: 'rahul@123hopes', role: 'admin' });
      console.log('✔ Admin seeded');
    } else {
      console.log('– Admin already exists');
    }

    // Doctors
    for (const doc of doctors) {
      if (!await User.findOne({ email: doc.email })) {
        await User.create({ name: doc.name, email: doc.email, password: 'demo123', role: 'doctor', department: doc.department });
        console.log(`✔ Doctor seeded: ${doc.name}`);
      } else {
        // Update existing doctor with department
        await User.findOneAndUpdate({ email: doc.email }, { department: doc.department });
        console.log(`– Doctor already exists, updated department: ${doc.name}`);
      }
    }

    // Patients
    for (const pat of patients) {
      if (!await User.findOne({ email: pat.email })) {
        await User.create({ name: pat.name, email: pat.email, password: 'demo123', role: 'patient' });
        console.log(`✔ Patient seeded: ${pat.name}`);
      } else {
        console.log(`– Patient already exists: ${pat.name}`);
      }
    }

    console.log('\nSeeding complete!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Connection error:', err);
    process.exit(1);
  });
