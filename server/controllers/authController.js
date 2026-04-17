const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const { sendWelcomeEmail } = require('../utils/emailService');

/**
 * Generate JWT token
 * @param {Object} payload - Data to encode in the token
 * @returns {string} JWT token string
 */
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * @desc    Register a new user and create a new tenant
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, email, password, tenantName } = req.body;

    // Create tenant slug from name
    const slug = tenantName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Check if tenant slug already exists
    const existingTenant = await Tenant.findOne({ slug });
    if (existingTenant) {
      return res.status(409).json({
        success: false,
        message: 'An organization with this name already exists. Please choose a different name.',
      });
    }

    // Create the tenant
    const tenant = await Tenant.create({
      name: tenantName,
      slug,
      plan: 'free',
    });

    // Check if email already exists within this tenant
    const existingUser = await User.findOne({ email, tenantId: tenant._id });
    if (existingUser) {
      await Tenant.findByIdAndDelete(tenant._id);
      return res.status(409).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    // Create admin user for the new tenant
    const user = await User.create({
      name,
      email,
      password,
      tenantId: tenant._id,
      role: 'admin', // First user of a tenant is always admin
    });

    // Generate token
    const token = generateToken({
      userId: user._id,
      tenantId: tenant._id,
      role: user.role,
    });

    // Send welcome email (async, non-blocking)
    sendWelcomeEmail(user.email, user.name, tenant.name, null);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: tenant._id,
          tenantName: tenant.name,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { email, password } = req.body;

    // Find user with password field included
    const user = await User.findOne({ email }).select('+password').populate('tenantId');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check if tenant is active
    if (!user.tenantId || !user.tenantId.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your organization account has been deactivated.',
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Generate token
    const token = generateToken({
      userId: user._id,
      tenantId: user.tenantId._id,
      role: user.role,
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId._id,
          tenantName: user.tenantId.name,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).populate('tenantId');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        tenantId: {
          _id: user.tenantId._id,
          name: user.tenantId.name,
          plan: user.tenantId.plan,
          webhookUrl: user.tenantId.webhookUrl || '',
        },
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new user to the current tenant (Admin only)
 * @route   POST /api/auth/users
 * @access  Private/Admin
 */
const addUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user already exists in this tenant
    const existingUser = await User.findOne({ email, tenantId: req.tenantId });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists in your organization.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      tenantId: req.tenantId,
      role: role || 'user',
    });

    // Get tenant name for the welcome email
    const tenant = await Tenant.findById(req.tenantId);
    const tenantName = tenant?.name || 'your organization';

    // Send welcome email with temporary password (async, non-blocking)
    sendWelcomeEmail(email, name, tenantName, password);

    res.status(201).json({
      success: true,
      message: 'User added successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users in the current tenant (Admin only)
 * @route   GET /api/auth/users
 * @access  Private/Admin
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ tenantId: req.tenantId })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Tenant settings (Admin only)
 * @route   PUT /api/auth/tenant
 * @access  Private (Admin)
 */
const updateTenant = async (req, res, next) => {
  try {
    const { webhookUrl } = req.body;
    
    const tenant = await Tenant.findByIdAndUpdate(
      req.tenantId,
      { webhookUrl: webhookUrl || '' },
      { new: true, runValidators: true }
    );

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    res.json({ success: true, data: tenant });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  addUser,
  getUsers,
  updateTenant,
};
