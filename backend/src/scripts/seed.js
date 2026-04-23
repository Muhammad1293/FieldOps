require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Job = require('../models/Job');
const Notification = require('../models/Notification');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([User.deleteMany({}), Job.deleteMany({}), Notification.deleteMany({})]);
  console.log('Cleared existing data');

  // Create users
  const admin = await User.create({ name: 'Admin User', email: 'admin@fieldops.com', password: 'password123', role: 'admin' });
  const tech1 = await User.create({ name: 'Alice Technician', email: 'alice@fieldops.com', password: 'password123', role: 'technician', skills: ['HVAC', 'Electrical'], availability: true });
  const tech2 = await User.create({ name: 'Bob Technician', email: 'bob@fieldops.com', password: 'password123', role: 'technician', skills: ['Plumbing', 'Repairs'], availability: true });
  const client1 = await User.create({ name: 'John Client', email: 'client@fieldops.com', password: 'password123', role: 'client', companyName: 'Acme Corp', phone: '+1-555-0101', address: '123 Main St, New York' });
  const client2 = await User.create({ name: 'Jane Client', email: 'jane@fieldops.com', password: 'password123', role: 'client', companyName: 'Beta LLC', phone: '+1-555-0102', address: '456 Oak Ave, Chicago' });

  console.log('Users created');

  // Create jobs
  await Job.create([
    { title: 'HVAC System Inspection', description: 'Annual inspection of HVAC units in building A', status: 'completed', priority: 'medium', client: client1._id, technician: tech1._id, scheduledAt: new Date(Date.now() - 7 * 86400000), completedAt: new Date(Date.now() - 6 * 86400000), location: { address: '123 Main St', city: 'New York' }, activityLog: [{ action: 'Job created', performedBy: admin._id, performedByRole: 'admin' }, { action: 'Status changed', field: 'status', oldValue: 'assigned', newValue: 'completed', performedBy: tech1._id, performedByRole: 'technician' }] },
    { title: 'Electrical Wiring Repair', description: 'Fix faulty wiring in office 3B, flickering lights reported', status: 'in_progress', priority: 'high', client: client1._id, technician: tech1._id, scheduledAt: new Date(Date.now() + 86400000), location: { address: '123 Main St', city: 'New York', notes: 'Access via main reception' }, activityLog: [{ action: 'Job created', performedBy: admin._id, performedByRole: 'admin' }, { action: 'Technician assigned', performedBy: admin._id, performedByRole: 'admin' }] },
    { title: 'Plumbing Leak Fix', description: 'Water leak under kitchen sink - needs immediate attention', status: 'assigned', priority: 'urgent', client: client2._id, technician: tech2._id, scheduledAt: new Date(Date.now() + 3600000), location: { address: '456 Oak Ave', city: 'Chicago' }, activityLog: [{ action: 'Job created', performedBy: client2._id, performedByRole: 'client' }] },
    { title: 'Security System Installation', description: 'Install new CCTV system across 4 entry points', status: 'pending', priority: 'medium', client: client2._id, location: { address: '456 Oak Ave', city: 'Chicago' }, activityLog: [{ action: 'Job created', performedBy: client2._id, performedByRole: 'client' }] },
    { title: 'Roof Inspection', description: 'Quarterly roof check after storm damage reported', status: 'on_hold', priority: 'high', client: client1._id, technician: tech2._id, location: { address: '123 Main St', city: 'New York' }, activityLog: [{ action: 'Job created', performedBy: admin._id, performedByRole: 'admin' }], notes: [{ content: 'Waiting for safety equipment to arrive before proceeding', author: tech2._id, authorRole: 'technician' }] },
  ]);

  console.log('Jobs created');
  console.log('\n=== Seed Complete ===');
  console.log('Login credentials:');
  console.log('  Admin:      admin@fieldops.com / password123');
  console.log('  Technician: alice@fieldops.com / password123');
  console.log('  Technician: bob@fieldops.com   / password123');
  console.log('  Client:     client@fieldops.com / password123');
  console.log('  Client:     jane@fieldops.com  / password123');

  await mongoose.disconnect();
};

seed().catch(err => { console.error(err); process.exit(1); });
