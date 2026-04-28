const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

mongoose.connect('mongodb://localhost:27017/hopes').then(async () => {
  const hash = await bcrypt.hash('123456', 10);
  console.log('Hashed:', hash);

  const db = mongoose.connection.db;
  const result = await db.collection('users').updateMany(
    { role: 'patient' },
    { $set: { password: hash } }
  );
  console.log('Updated', result.modifiedCount, 'patients → password is now: 123456');
  mongoose.disconnect();
}).catch(err => {
  console.error(err);
  process.exit(1);
});
