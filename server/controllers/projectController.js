const crypto = require('crypto');
const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { sendNewProjectEmail } = require('../utils/emailService');

/**
 * @desc    Get all projects for the current tenant
 * @route   GET /api/projects
 * @access  Private
 */
const getProjects = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    
    // Build query with tenant isolation
    const query = { tenantId: req.tenantId };
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const projects = await Project.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    // Get task counts and members for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCount = await Task.countDocuments({
          projectId: project._id,
          tenantId: req.tenantId,
        });
        const completedCount = await Task.countDocuments({
          projectId: project._id,
          tenantId: req.tenantId,
          status: 'done',
        });

        // Find all unique users assigned to tasks in this project
        const memberIds = await Task.distinct('assignedTo', {
          projectId: project._id,
          tenantId: req.tenantId,
          assignedTo: { $ne: null }
        });
        
        // Combine implicit (from tasks) and explicit (from project.members)
        const explicitMembers = project.members || [];
        const allMemberIds = [...new Set([...explicitMembers.map(id => id.toString()), ...memberIds.map(id => id.toString())])];
        
        const members = await User.find({ _id: { $in: allMemberIds } }).select('name email avatar role');

        return {
          ...project.toObject(),
          taskCount,
          completedCount,
          members,
        };
      })
    );

    res.json({
      success: true,
      count: projects.length,
      data: projectsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single project by ID
 * @route   GET /api/projects/:id
 * @access  Private
 */
const getProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      tenantId: req.tenantId,
    }).populate('createdBy', 'name email');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    res.json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new project
 * @route   POST /api/projects
 * @access  Private/Admin
 */
const createProject = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const project = await Project.create({
      title: req.body.title,
      description: req.body.description || '',
      color: req.body.color || '#2dd4bf',
      tenantId: req.tenantId,
      createdBy: req.userId,
      members: [req.userId],
    });

    const populated = await project.populate('createdBy', 'name email');

    // Notify all team members about the new project (async, non-blocking)
    const teamMembers = await User.find({ tenantId: req.tenantId }).select('email');
    const emails = teamMembers.map((u) => u.email).filter((e) => e !== req.user.email);
    if (emails.length > 0) {
      const Tenant = require('../models/Tenant');
      const tenant = await Tenant.findById(req.tenantId);
      sendNewProjectEmail(emails, project.title, req.user.name, tenant?.name || 'your organization');
    }

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: { ...populated.toObject(), taskCount: 0, completedCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a project
 * @route   PUT /api/projects/:id
 * @access  Private/Admin
 */
const updateProject = async (req, res, next) => {
  try {
    const updateData = {};
    if (req.body.title) updateData.title = req.body.title;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.status) updateData.status = req.body.status;
    if (req.body.color) updateData.color = req.body.color;

    let updateOperation = { $set: updateData };
    if (req.body.addMember) {
      updateOperation.$addToSet = { members: req.body.addMember };
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      updateOperation,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a project and all its tasks
 * @route   DELETE /api/projects/:id
 * @access  Private/Admin
 */
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      tenantId: req.tenantId,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Delete all tasks associated with this project
    await Task.deleteMany({ projectId: project._id, tenantId: req.tenantId });
    
    // Delete the project
    await Project.findByIdAndDelete(project._id);

    res.json({
      success: true,
      message: 'Project and all associated tasks deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate magic public link for a project
 * @route   POST /api/projects/:id/magic-link
 * @access  Private (Admin)
 */
const generateMagicLink = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, tenantId: req.tenantId });
    
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (!project.publicToken) {
      project.publicToken = crypto.randomBytes(20).toString('hex');
    }
    
    project.isPublic = !project.isPublic; // Toggle public on/off
    await project.save();

    res.json({
      success: true,
      message: project.isPublic ? 'Public link copied' : 'Public link disabled',
      data: {
        isPublic: project.isPublic,
        url: project.isPublic ? `${process.env.CLIENT_URL || 'http://localhost:5173'}/p/${project.publicToken}` : null
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  generateMagicLink,
};
