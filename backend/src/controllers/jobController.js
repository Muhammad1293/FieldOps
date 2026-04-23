const Job = require('../models/Job');
const User = require('../models/User');
const { notifyJobAssigned, notifyStatusChanged, notifyJobCreated, notifyNoteAdded } = require('../utils/notifications');

const buildJobFilter = (user, query) => {
  const filter = { isDeleted: false };
  if (user.role === 'client') filter.client = user._id;
  if (user.role === 'technician') filter.technician = user._id;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.technician && user.role === 'admin') filter.technician = query.technician;
  if (query.client && user.role === 'admin') filter.client = query.client;
  return filter;
};

exports.getJobs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = buildJobFilter(req.user, req.query);
    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('client', 'name email companyName')
        .populate('technician', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Job.countDocuments(filter)
    ]);

    res.json({ success: true, jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('client', 'name email companyName phone address')
      .populate('technician', 'name email phone skills')
      .populate('notes.author', 'name role')
      .populate('activityLog.performedBy', 'name role');

    if (!job || job.isDeleted) return res.status(404).json({ success: false, message: 'Job not found' });

    // Clients can only see their own jobs
    if (req.user.role === 'client' && job.client._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    // Technicians can only see their assigned jobs
    if (req.user.role === 'technician' && job.technician?._id?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createJob = async (req, res) => {
  try {
    const { title, description, priority, scheduledAt, location, technicianId } = req.body;

    // Client creates job for themselves; admin can specify clientId
    const clientId = req.user.role === 'client' ? req.user._id : req.body.clientId;
    if (!clientId) return res.status(400).json({ success: false, message: 'clientId is required' });

    const jobData = {
      title, description, priority, scheduledAt, location,
      client: clientId,
      activityLog: [{ action: 'Job created', performedBy: req.user._id, performedByRole: req.user.role }]
    };

    // Admin can assign technician at creation
    if (technicianId && req.user.role === 'admin') {
      jobData.technician = technicianId;
      jobData.status = 'assigned';
      jobData.activityLog.push({ action: 'Technician assigned', newValue: technicianId, performedBy: req.user._id, performedByRole: req.user.role });
    }

    const job = await Job.create(jobData);
    await job.populate('client', 'name email companyName');

    // Notify admins of new job (if client created)
    if (req.user.role === 'client') {
      const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
      await notifyJobCreated(job, admins.map(a => a._id));
    }

    // Notify technician if assigned
    if (jobData.technician) {
      const tech = await User.findById(technicianId);
      if (tech) await notifyJobAssigned(job, tech);
    }

    res.status(201).json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job || job.isDeleted) return res.status(404).json({ success: false, message: 'Job not found' });

    const { title, description, priority, scheduledAt, location, status, technicianId } = req.body;
    const activityEntries = [];
    const oldStatus = job.status;

    // Role-based field access
    if (req.user.role === 'admin') {
      if (title !== undefined) { activityEntries.push({ action: 'Title updated', field: 'title', oldValue: job.title, newValue: title, performedBy: req.user._id, performedByRole: 'admin' }); job.title = title; }
      if (description !== undefined) job.description = description;
      if (priority !== undefined) job.priority = priority;
      if (scheduledAt !== undefined) job.scheduledAt = scheduledAt;
      if (location !== undefined) job.location = location;

      // Reassign technician
      if (technicianId !== undefined) {
        const oldTech = job.technician;
        job.technician = technicianId || null;
        job.status = technicianId ? 'assigned' : 'pending';
        activityEntries.push({ action: technicianId ? 'Technician assigned' : 'Technician unassigned', field: 'technician', oldValue: oldTech?.toString(), newValue: technicianId, performedBy: req.user._id, performedByRole: 'admin' });
        if (technicianId) {
          const tech = await User.findById(technicianId);
          if (tech) await notifyJobAssigned(job, tech);
        }
      }
    }

    // Technician can only update status (limited transitions)
    if (req.user.role === 'technician') {
      if (job.technician?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not your job' });
      }
      const allowedTransitions = { assigned: ['in_progress'], in_progress: ['on_hold', 'completed'], on_hold: ['in_progress'] };
      if (status && !allowedTransitions[job.status]?.includes(status)) {
        return res.status(400).json({ success: false, message: `Cannot transition from ${job.status} to ${status}` });
      }
    }

    // Admin can set any status
    if (status && (req.user.role === 'admin' || req.user.role === 'technician')) {
      if (status !== job.status) {
        activityEntries.push({ action: 'Status changed', field: 'status', oldValue: job.status, newValue: status, performedBy: req.user._id, performedByRole: req.user.role });
        job.status = status;
        if (status === 'completed') job.completedAt = new Date();

        // Notify client about status change
        await notifyStatusChanged(job, oldStatus, status, job.client);
        // Notify technician if admin changed status
        if (req.user.role === 'admin' && job.technician) {
          await notifyStatusChanged(job, oldStatus, status, job.technician);
        }
      }
    }

    job.activityLog.push(...activityEntries);
    await job.save();
    await job.populate('client', 'name email companyName');
    await job.populate('technician', 'name email');

    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addNote = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job || job.isDeleted) return res.status(404).json({ success: false, message: 'Job not found' });

    // Access check
    if (req.user.role === 'client' && job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (req.user.role === 'technician' && job.technician?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const note = { content: req.body.content, author: req.user._id, authorRole: req.user.role };
    job.notes.push(note);
    job.activityLog.push({ action: 'Note added', performedBy: req.user._id, performedByRole: req.user.role });
    await job.save();

    // Notify relevant parties
    const recipients = new Set();
    if (req.user.role !== 'client') recipients.add(job.client.toString());
    if (req.user.role !== 'technician' && job.technician) recipients.add(job.technician.toString());

    for (const rid of recipients) {
      await notifyNoteAdded(job, rid, req.user.name);
    }

    await job.populate('notes.author', 'name role');
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, { isDeleted: true, deletedAt: new Date() }, { new: true });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, message: 'Job deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.restoreJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, { isDeleted: false, deletedAt: null }, { new: true });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
