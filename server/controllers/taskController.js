const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { sendTaskAssignedEmail, sendTaskCompletedEmail } = require('../utils/emailService');
const { sendWebhookNotification } = require('../utils/webhookService');

/**
 * @desc    Get all tasks for a project (tenant-scoped)
 * @route   GET /api/tasks?projectId=xxx
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const { projectId, status, priority, assignedTo, search } = req.query;

    // Build query with tenant isolation
    const query = { tenantId: req.tenantId };
    
    // If the user is not an admin, they should only see tasks assigned to them
    if (req.user && req.user.role !== 'admin') {
      query.assignedTo = req.user._id;
    }

    if (projectId) query.projectId = projectId;
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    
    // Only allow querying other users if the requester is an admin
    if (assignedTo) {
      if (req.user.role === 'admin') {
        query.assignedTo = assignedTo;
      }
    }
    
    if (search) query.title = { $regex: search, $options: 'i' };

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email avatar')
      .populate('projectId', 'title color')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTask = async (req, res, next) => {
  try {
    const query = {
      _id: req.params.id,
      tenantId: req.tenantId,
    };

    if (req.user && req.user.role !== 'admin') {
      query.assignedTo = req.user._id;
    }

    const task = await Task.findOne(query)
      .populate('assignedTo', 'name email avatar')
      .populate('projectId', 'title color')
      .populate('comments.user', 'name avatar');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private
 */
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    // Verify the project belongs to this tenant
    const project = await Project.findOne({
      _id: req.body.projectId,
      tenantId: req.tenantId,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found in your organization.',
      });
    }

    const task = await Task.create({
      title: req.body.title,
      description: req.body.description || '',
      projectId: req.body.projectId,
      tenantId: req.tenantId,
      assignedTo: req.body.assignedTo || null,
      status: req.body.status || 'todo',
      priority: req.body.priority || 'medium',
      dueDate: req.body.dueDate || null,
      bounty: req.body.bounty || 0,
    });

    const populated = await task.populate([
      { path: 'assignedTo', select: 'name email avatar' },
      { path: 'projectId', select: 'title color' },
      { path: 'comments.user', select: 'name avatar' }
    ]);

    // Send Webhook for Slack/Teams if configured
    sendWebhookNotification(
      req.tenantId, 
      `📝 New Task Created: *${task.title}* [Priority: ${task.priority}]`, 
      { project: project.title, assignedTo: populated.assignedTo ? populated.assignedTo.name : 'Unassigned', status: task.status }
    );

    // Send task assignment email if task is assigned to someone
    if (task.assignedTo && populated.assignedTo) {
      sendTaskAssignedEmail(
        populated.assignedTo.email,
        populated.assignedTo.name,
        task.title,
        project.title,
        req.user.name,
        task.priority,
        task.dueDate
      );
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a task
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    // Build update object (only include provided fields)
    const updateFields = {};
    const allowedFields = ['title', 'description', 'status', 'priority', 'assignedTo', 'dueDate', 'attachmentUrl', 'attachmentPublicId', 'attachmentOriginalName', 'subtasks', 'bounty'];
    
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateFields[field] = req.body[field];
      }
    });

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      updateFields,
      { new: true, runValidators: true }
    )
      .populate('assignedTo', 'name email avatar')
      .populate('projectId', 'title color');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    // Send email notifications based on what changed
    // 1. If task was assigned to someone new
    if (req.body.assignedTo && task.assignedTo) {
      sendTaskAssignedEmail(
        task.assignedTo.email,
        task.assignedTo.name,
        task.title,
        task.projectId?.title || 'Unknown Project',
        req.user.name,
        task.priority,
        task.dueDate
      );
    }

    // 2. If task was marked as done, notify all admins and process bounty
    if (req.body.status === 'done') {
      
      // Feature: Gamification Bounty System
      if (task.bounty > 0 && !task.bountyAwarded && task.assignedTo) {
        await User.findByIdAndUpdate(task.assignedTo._id, { $inc: { xp: task.bounty } });
        task.bountyAwarded = true;
        await task.save();
      }

      const admins = await User.find({ tenantId: req.tenantId, role: 'admin' }).select('email name');
      admins.forEach((admin) => {
        if (admin.email !== req.user.email) {
          sendTaskCompletedEmail(
            admin.email,
            admin.name,
            task.title,
            req.user.name,
            task.projectId?.title || 'Unknown Project'
          );
        }
      });
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Private/Admin
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      tenantId: req.tenantId,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a comment to a task
 * @route   POST /api/tasks/:id/comments
 * @access  Private
 */
const addTaskComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      { $push: { comments: { user: req.user._id, text } } },
      { new: true }
    )
      .populate('comments.user', 'name avatar');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    
    // Optional Real-time alert here in the future
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addTaskComment,
};
