const express = require('express');
const InventoryItem = require('../models/InventoryItem');
const Order = require('../models/Order');
const { requireAuth, requireRole } = require('../middleware/auth');
const { checkLowStockAndNotify } = require('../jobs/stockMonitor');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/inventory', async (req, res) => {
  try {
    const items = await InventoryItem.find({}).sort({ category: 1, name: 1 });
    const defaultThreshold = Number(process.env.LOW_STOCK_THRESHOLD) || 20;
    return res.json({ items, defaultThreshold });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load inventory', error: err.message });
  }
});

router.patch('/inventory/:id', async (req, res) => {
  try {
    const { quantity, threshold } = req.body;
    const updates = {};

    if (quantity !== undefined) {
      const parsedQty = Number(quantity);
      if (!Number.isFinite(parsedQty) || parsedQty < 0) {
        return res.status(400).json({ message: 'Quantity must be a non-negative number' });
      }
      updates.quantity = parsedQty;
    }

    if (threshold !== undefined) {
      const parsedThreshold = Number(threshold);
      if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
        return res.status(400).json({ message: 'Threshold must be a non-negative number' });
      }
      updates.threshold = parsedThreshold;
    }

    const updated = await InventoryItem.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!updated) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    return res.json({ item: updated });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update inventory item', error: err.message });
  }
});

router.post('/inventory/check-alerts', async (req, res) => {
  try {
    const result = await checkLowStockAndNotify();
    return res.json({ message: 'Stock check completed', ...result });
  } catch (err) {
    return res.status(500).json({ message: 'Stock check failed', error: err.message });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update order status', error: err.message });
  }
});

module.exports = router;
