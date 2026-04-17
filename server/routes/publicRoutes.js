const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const Task = require('../models/Task');

/**
 * Public Client Portal Route
 * GET /api/public/projects/:token
 * Access: Public (no auth required)
 */
router.get('/projects/:token', async (req, res, next) => {
  try {
    const project = await Project.findOne({ publicToken: req.params.token, isPublic: true });
    
    if (!project) {
      return res.status(404).json({ success: false, message: 'Invalid or expired project link' });
    }

    // Only get relevant info for clients, exclude sensitive internal data or comments
    const tasks = await Task.find({ projectId: project._id })
      .select('title description status priority dueDate subtasks createdAt')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        project: {
          title: project.title,
          description: project.description,
          status: project.status,
          color: project.color
        },
        tasks
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;