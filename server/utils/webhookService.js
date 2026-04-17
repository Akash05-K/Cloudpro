const axios = require('axios');
const Tenant = require('../models/Tenant');

/**
 * Service to fire third-party webhooks (e.g., Slack, Microsoft Teams).
 * Useful for "Third-Party Integrations" advancement.
 */
const sendWebhookNotification = async (tenantId, message, payload) => {
  try {
    const tenant = await Tenant.findById(tenantId);
    if (!tenant || !tenant.webhookUrl) {
      return; // No webhook configured for this organization
    }

    // Standard Slack / MS Teams Payload
    const data = {
      text: message,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*${message}*\n${payload ? '```' + JSON.stringify(payload, null, 2) + '```' : ''}`
          }
        }
      ]
    };

    await axios.post(tenant.webhookUrl, data, {
      headers: { 'Content-Type': 'application/json' }
    });
    
    console.log(`[Webhook] Successfully sent notification to Tenant: ${tenant.name}`);
  } catch (error) {
    console.error(`[Webhook Error] Failed to send webhook for tenant ${tenantId}:`, error.message);
  }
};

module.exports = {
  sendWebhookNotification
};
