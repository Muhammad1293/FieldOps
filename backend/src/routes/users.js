const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createUser, getUsers, getUser, updateUser, deleteUser, restoreUser, getTechnicians } = require('../controllers/userController');

router.use(protect);
router.get('/technicians', getTechnicians); // Admin + internal use
router.use(authorize('admin'));
router.post('/', createUser);
router.get('/', getUsers);
router.get('/:id', getUser);
router.patch('/:id', updateUser);
router.delete('/:id', deleteUser);
router.patch('/:id/restore', restoreUser);

module.exports = router;
