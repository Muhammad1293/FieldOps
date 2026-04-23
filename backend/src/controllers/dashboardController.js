const Job = require('../models/Job');
const User = require('../models/User');
const Notification = require('../models/Notification');

exports.getAdminDashboard = async (req, res) => {
  try {
    const [
      totalJobs,
      jobsByStatus,
      jobsByPriority,
      totalUsers,
      recentJobs,
      overduePending,
    ] = await Promise.all([
      Job.countDocuments({ isDeleted: false }),
      Job.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Job.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$priority', count: { $sum: 1 } } }
      ]),
      User.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]),
      Job.find({ isDeleted: false })
        .populate('client', 'name companyName')
        .populate('technician', 'name')
        .sort({ createdAt: -1 })
        .limit(5),
      Job.countDocuments({
        isDeleted: false,
        status: { $in: ['pending', 'assigned'] },
        scheduledAt: { $lt: new Date() }
      }),
    ]);

    const availableTechs = await User.countDocuments({ role: 'technician', isActive: true, availability: true });

    res.json({
      success: true,
      stats: {
        totalJobs,
        jobsByStatus: Object.fromEntries(jobsByStatus.map(s => [s._id, s.count])),
        jobsByPriority: Object.fromEntries(jobsByPriority.map(p => [p._id, p.count])),
        usersByRole: Object.fromEntries(totalUsers.map(u => [u._id, u.count])),
        availableTechnicians: availableTechs,
        overdueJobs: overduePending,
        recentJobs,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getTechnicianDashboard = async (req, res) => {
  try {
    const techId = req.user._id;
    const [myJobs, jobsByStatus] = await Promise.all([
      Job.find({ technician: techId, isDeleted: false, status: { $in: ['assigned', 'in_progress', 'on_hold'] } })
        .populate('client', 'name companyName')
        .sort({ scheduledAt: 1 }),
      Job.aggregate([
        { $match: { technician: techId, isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      stats: {
        activeJobs: myJobs,
        jobsByStatus: Object.fromEntries(jobsByStatus.map(s => [s._id, s.count])),
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getClientDashboard = async (req, res) => {
  try {
    const clientId = req.user._id;
    const [myJobs, jobsByStatus] = await Promise.all([
      Job.find({ client: clientId, isDeleted: false })
        .populate('technician', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(10),
      Job.aggregate([
        { $match: { client: clientId, isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      stats: {
        recentJobs: myJobs,
        jobsByStatus: Object.fromEntries(jobsByStatus.map(s => [s._id, s.count])),
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
