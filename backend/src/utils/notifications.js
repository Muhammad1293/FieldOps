const Notification = require('../models/Notification');

const createNotification = async ({ recipient, type, title, message, job }) => {
  try {
    await Notification.create({ recipient, type, title, message, job });
  } catch (err) {
    console.error('Notification creation failed:', err.message);
  }
};

exports.notifyJobAssigned = async (job, technician) => {
  await createNotification({
    recipient: technician._id,
    type: 'job_assigned',
    title: 'New Job Assigned',
    message: `You have been assigned to job: "${job.title}"`,
    job: job._id,
  });
};

exports.notifyStatusChanged = async (job, oldStatus, newStatus, notifyUserId) => {
  await createNotification({
    recipient: notifyUserId,
    type: 'job_status_changed',
    title: 'Job Status Updated',
    message: `Job "${job.title}" status changed from ${oldStatus} to ${newStatus}`,
    job: job._id,
  });
};

exports.notifyJobCreated = async (job, adminIds) => {
  for (const adminId of adminIds) {
    await createNotification({
      recipient: adminId,
      type: 'job_created',
      title: 'New Job Created',
      message: `A new job "${job.title}" has been submitted`,
      job: job._id,
    });
  }
};

exports.notifyNoteAdded = async (job, recipientId, authorName) => {
  await createNotification({
    recipient: recipientId,
    type: 'note_added',
    title: 'New Note on Job',
    message: `${authorName} added a note to job "${job.title}"`,
    job: job._id,
  });
};
