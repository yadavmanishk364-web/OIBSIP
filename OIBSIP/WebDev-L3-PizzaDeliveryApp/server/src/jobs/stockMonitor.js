const cron = require('node-cron');
const InventoryItem = require('../models/InventoryItem');
const { sendMail } = require('../utils/mailer');

function getDefaultThreshold() {
  const parsed = Number(process.env.LOW_STOCK_THRESHOLD);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 20;
}

async function checkLowStockAndNotify() {
  const defaultThreshold = getDefaultThreshold();
  const items = await InventoryItem.find({});

  const lowItems = items.filter((item) => {
    const limit = typeof item.threshold === 'number' && item.threshold >= 0 ? item.threshold : defaultThreshold;
    return item.quantity < limit;
  });

  if (lowItems.length === 0) {
    return { lowCount: 0, alerted: false };
  }

  const adminRecipient = process.env.ADMIN_EMAIL || 'admin@example.com';
  const lines = lowItems.map((entry) => {
    const limit = typeof entry.threshold === 'number' && entry.threshold >= 0 ? entry.threshold : defaultThreshold;
    return `- [${entry.category.toUpperCase()}] ${entry.name}: ${entry.quantity} left (threshold: ${limit})`;
  });

  await sendMail({
    to: adminRecipient,
    subject: `Low Inventory Alert (${lowItems.length} item(s) below threshold)`,
    text: `The following pizza ingredients are below their stock threshold:\n\n${lines.join('\n')}`,
  });

  const ids = lowItems.map((i) => i._id);
  await InventoryItem.updateMany({ _id: { $in: ids } }, { $set: { lastAlertSentAt: new Date() } });

  return { lowCount: lowItems.length, alerted: true };
}

function startStockMonitorJob() {
  const schedule = process.env.CRON_SCHEDULE || '*/15 * * * *';
  if (!cron.validate(schedule)) {
    cron.schedule('*/15 * * * *', () => {
      checkLowStockAndNotify().catch((e) => console.error('Stock monitor error:', e.message));
    });
    return;
  }

  cron.schedule(schedule, () => {
    checkLowStockAndNotify().catch((e) => console.error('Stock monitor error:', e.message));
  });
}

module.exports = { checkLowStockAndNotify, startStockMonitorJob };
