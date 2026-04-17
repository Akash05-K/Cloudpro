const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addTaskComment,
} = require('../controllers/taskController');
const auth = require('../middleware/auth');
const tenant = require('../middleware/tenant');
const roleCheck = require('../middleware/roleCheck');
const { taskValidation, taskUpdateValidation, mongoIdParam } = require('../utils/validators');

/**
 * Task Routes
 * All routes are protected and tenant-scoped.
 * 
 * GET    /api/tasks           - List tasks (with optional filters)
 * GET    /api/tasks/:id       - Get single task
 * POST   /api/tasks           - Create task (any role)
 * PUT    /api/tasks/:id       - Update task (any role)
 * DELETE /api/tasks/:id       - Delete task (admin only)
 */

// Apply auth and tenant middleware to all routes
router.use(auth, tenant);

router.get('/', getTasks);
router.get('/:id', mongoIdParam(), getTask);
router.post('/', taskValidation, createTask);
router.put('/:id', mongoIdParam(), taskUpdateValidation, updateTask);
router.post('/:id/comments', mongoIdParam(), addTaskComment);
router.delete('/:id', roleCheck('admin'), mongoIdParam(), deleteTask);

module.exports = router;
