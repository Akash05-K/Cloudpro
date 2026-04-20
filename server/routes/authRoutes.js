const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  addUser,
  getUsers,
  updateTenant,
} = require('../controllers/authController');
const auth = require('../middleware/auth');
const tenant = require('../middleware/tenant');
const roleCheck = require('../middleware/roleCheck');
const { registerValidation, loginValidation } = require('../utils/validators');

/**
 * Auth Routes
 * 
 * POST   /api/auth/register  - Register new user + create tenant
 * POST   /api/auth/login     - Login and get JWT token
 * GET    /api/auth/me        - Get current user profile (protected)
 * POST   /api/auth/users     - Add user to tenant (admin only)
 * GET    /api/auth/users     - List tenant users (admin only)
 */

// Public routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);

// Protected routes
router.get('/me', auth, getMe);

// Admin-only routes
router.post('/users', auth, tenant, roleCheck('admin'), addUser);
router.put('/tenant', auth, tenant, roleCheck('admin'), updateTenant);

// Organization routes (accessible to all tenant users)
router.get('/users', auth, tenant, getUsers);

module.exports = router;
