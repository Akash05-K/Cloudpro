const mongoose = require('mongoose');

/**
 * Tenant Model
 * Represents an organization/company in the multi-tenant system.
 * Each tenant has isolated data - users, projects, and tasks
 * are all scoped to a specific tenant.
 */
const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tenant name is required'],
      trim: true,
      maxlength: [100, 'Tenant name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [50, 'Slug cannot exceed 50 characters'],
    },
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Third-Party Integrations: Slack/Teams Webhooks
    webhookUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast slug lookups (subdomain-based tenant resolution)
tenantSchema.index({ slug: 1 });

module.exports = mongoose.model('Tenant', tenantSchema);
