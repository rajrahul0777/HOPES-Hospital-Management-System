const express = require('express');
const app = express();
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

console.log('Registered Routes:');
app._router.stack.forEach(function(r){
  if (r.route && r.route.path){
    console.log(r.route.stack[0].method.toUpperCase() + ' ' + r.route.path);
  } else if (r.name === 'router') {
    r.handle.stack.forEach(function(sr) {
        if(sr.route) {
            console.log(sr.route.stack[0].method.toUpperCase() + ' ' + '/api/admin' + sr.route.path);
        }
    })
  }
});
