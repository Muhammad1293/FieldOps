const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getJobs, getJob, createJob, updateJob, addNote, deleteJob, restoreJob } = require('../controllers/jobController');

router.use(protect);
router.get('/', getJobs);
router.post('/', createJob);
router.get('/:id', getJob);
router.patch('/:id', updateJob);
router.post('/:id/notes', addNote);
router.delete('/:id', authorize('admin'), deleteJob);
router.patch('/:id/restore', authorize('admin'), restoreJob);

module.exports = router;
