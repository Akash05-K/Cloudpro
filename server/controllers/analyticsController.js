const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

/**
 * @desc    Get analytics data for admin dashboard
 * @route   GET /api/analytics
 * @access  Private/Admin
 * 
 * Returns tenant-scoped metrics:
 * - Summary counts (projects, tasks, users)
 * - Task status distribution
 * - Task priority distribution
 * - Tasks created over time (last 30 days)
 * - Project completion rates
 */
const getAnalytics = async (req, res, next) => {
  try {
    const tenantId = req.tenantId;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const burnoutRadarPromise = Task.aggregate([
      { $match: { tenantId } },
      { 
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          overdueTasks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $lt: ['$dueDate', new Date()] },
                    { $ne: ['$status', 'done'] }
                  ]
                }, 1, 0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$user.name', 'Unassigned'] },
          totalTasks: 1,
          completedTasks: 1,
          overdueTasks: 1,
        }
      }
    ]).then(results => results.map(user => {
      // Calculate a simple burnout score (0-100) based on overdue ratio and sheer volume
      const incomplete = Math.max(0, user.totalTasks - user.completedTasks);
      const overdueRatio = user.totalTasks > 0 ? (user.overdueTasks / user.totalTasks) : 0;
      const volumePenalty = Math.min(incomplete / 10, 1); // 10 incomplete tasks max out this factor
      
      const score = Math.round(((overdueRatio * 0.7) + (volumePenalty * 0.3)) * 100);
      return { ...user, burnoutScore: score };
    })).then(results => results.sort((a, b) => b.burnoutScore - a.burnoutScore));

    // Run all aggregation queries in parallel for performance
    const [
      burnoutRadar,
      projectCount,
      taskCount,
      userCount,
      tasksByStatus,
      tasksByPriority,
      tasksOverTime,
      projectStats,
      recentTasks,
    ] = await Promise.all([
      burnoutRadarPromise,
      // Total project count
      Project.countDocuments({ tenantId }),
      
      // Total task count
      Task.countDocuments({ tenantId }),
      
      // Total user count
      User.countDocuments({ tenantId }),
      
      // Tasks grouped by status
      Task.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      
      // Tasks grouped by priority
      Task.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      
      // Tasks created in last 30 days (grouped by date)
      Task.aggregate([
        {
          $match: {
            tenantId,
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      
      // Project-level stats (task counts per project)
      Project.aggregate([
        { $match: { tenantId } },
        {
          $lookup: {
            from: 'tasks',
            localField: '_id',
            foreignField: 'projectId',
            as: 'tasks',
          },
        },
        {
          $project: {
            title: 1,
            color: 1,
            totalTasks: { $size: '$tasks' },
            completedTasks: {
              $size: {
                $filter: {
                  input: '$tasks',
                  cond: { $eq: ['$$this.status', 'done'] },
                },
              },
            },
          },
        },
        { $sort: { totalTasks: -1 } },
        { $limit: 10 },
      ]),
      
      // Recent 5 tasks
      Task.find({ tenantId })
        .populate('assignedTo', 'name')
        .populate('projectId', 'title color')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // Format status distribution for charts
    const statusLabels = ['todo', 'in-progress', 'review', 'done'];
    const statusDistribution = statusLabels.map((label) => {
      const found = tasksByStatus.find((s) => s._id === label);
      return { name: label, value: found ? found.count : 0 };
    });

    // Format priority distribution for charts
    const priorityLabels = ['low', 'medium', 'high', 'urgent'];
    const priorityDistribution = priorityLabels.map((label) => {
      const found = tasksByPriority.find((p) => p._id === label);
      return { name: label, value: found ? found.count : 0 };
    });

    // Calculate completion rate
    const completedTasks = tasksByStatus.find((s) => s._id === 'done');
    const completionRate = taskCount > 0
      ? Math.round(((completedTasks?.count || 0) / taskCount) * 100)
      : 0;

    // Format burnout radar data
    const formattedBurnoutRadar = burnoutRadar.map(member => ({
      name: member.name,
      score: member.burnoutScore,
      overdue: member.overdueTasks,
      completed: member.completedTasks,
      total: member.totalTasks
    }));

    res.json({
      success: true,
      data: {
        summary: {
          projects: projectCount,
          tasks: taskCount,
          users: userCount,
          completionRate,
        },
        burnoutRadar: formattedBurnoutRadar,
        statusDistribution,
        priorityDistribution,
        tasksOverTime,
        projectStats,
        recentTasks,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalytics };
