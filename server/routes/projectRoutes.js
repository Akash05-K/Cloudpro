const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  generateMagicLink
} = require('../controllers/projectController');
const auth = require('../middleware/auth');
const tenant = require('../middleware/tenant');
const roleCheck = require('../middleware/roleCheck');
const { projectValidation, mongoIdParam } = require('../utils/validators');

/**
 * Project Routes
 * All routes are protected and tenant-scoped.
 * 
 * GET    /api/projects       - List all tenant projects
 * GET    /api/projects/:id   - Get single project
 * POST   /api/projects       - Create project (admin only)
 * PUT    /api/projects/:id   - Update project (admin only)
 * DELETE /api/projects/:id   - Delete project + tasks (admin only)
 */

// Apply auth and tenant middleware to all routes
router.use(auth, tenant);

router.get('/', getProjects);
router.get('/:id', mongoIdParam(), getProject);
router.post('/', roleCheck('admin'), projectValidation, createProject);
router.put('/:id', roleCheck('admin'), mongoIdParam(), projectValidation, updateProject);
router.delete('/:id', roleCheck('admin'), mongoIdParam(), deleteProject);router.post('/:id/magic-link', roleCheck(['Admin']), mongoIdParam(), generateMagicLink);
module.exports = router;
