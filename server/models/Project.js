const mongoose = require('mongoose');

/**
 * Project Model
 * Projects are the primary organizational unit, scoped to a tenant.
 * Each project can contain multiple tasks.
 */
const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'archived', 'completed'],
      default: 'active',
    },
    members: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    color: {
      type: String,
      default: '#2dd4bf', // Default turquoise
    },
    publicToken: {
      type: String,
      default: null,
    },
    isPublic: {
      type: Boolean,
      default: false,
    }
  },
  {
    timestamps: true,
    // Virtual for task count
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for tenant-scoped queries
projectSchema.index({ tenantId: 1 });
projectSchema.index({ tenantId: 1, status: 1 });
projectSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = mongoose.model('Project', projectSchema);
