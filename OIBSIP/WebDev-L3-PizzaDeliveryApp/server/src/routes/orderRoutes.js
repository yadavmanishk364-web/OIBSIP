const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const InventoryItem = require('../models/InventoryItem');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function deductStockForItems(items) {
  const ingredientNames = [];
  for (const item of items) {
    const qty = Number(item.quantity || 1);
    if (item.config) {
      if (item.config.base) ingredientNames.push({ name: item.config.base, qty });
      if (item.config.sauce) ingredientNames.push({ name: item.config.sauce, qty });
      if (item.config.cheese) ingredientNames.push({ name: item.config.cheese, qty });
      if (Array.isArray(item.config.veggies)) {
        item.config.veggies.forEach((v) => ingredientNames.push({ name: v, qty }));
      }
    }
  }

  for (const entry of ingredientNames) {
    await InventoryItem.findOneAndUpdate(
      { name: entry.name, quantity: { $gte: entry.qty } },
      { $inc: { quantity: -entry.qty } }
    );
  }
}

router.post('/', requireAuth, async (req, res) => {
  try {
    const { items, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'At least one pizza item is required' });
    }
    if (!deliveryAddress || !deliveryAddress.trim()) {
      return res.status(400).json({ message: 'Delivery address is required' });
    }

    const totalAmount = items.reduce((sum, item) => {
      const unit = Number(item.unitPrice || 0);
      const qty = Math.max(1, Number(item.quantity || 1));
      return sum + unit * qty;
    }, 0);

    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'Order total must be greater than zero' });
    }

    const order = await Order.create({
      userId: req.user._id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      deliveryAddress: deliveryAddress.trim(),
      items,
      totalAmount,
      status: 'Order Received',
      paymentStatus: 'Pending',
    });

    const rzp = getRazorpayClient();
    if (rzp) {
      const rzpOrder = await rzp.orders.create({
        amount: Math.round(totalAmount * 100),
        currency: 'INR',
        receipt: `rcpt_${order._id}`,
      });
      order.razorpayOrderId = rzpOrder.id;
      order.paymentMode = 'razorpay_test';
      await order.save();

      return res.status(201).json({
        order,
        razorpay: {
          keyId: process.env.RAZORPAY_KEY_ID,
          razorpayOrderId: rzpOrder.id,
          amountInPaise: rzpOrder.amount,
          currency: rzpOrder.currency,
        },
      });
    }

    order.paymentMode = 'local_test_fallback';
    await order.save();

    return res.status(201).json({
      order,
      razorpay: null,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create order', error: err.message });
  }
});

router.post('/:id/verify-payment', requireAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, simulateSuccess } = req.body;
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.paymentStatus === 'Paid') {
      return res.json({ order, message: 'Payment already confirmed' });
    }

    if (process.env.RAZORPAY_KEY_SECRET && razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(payload)
        .digest('hex');

      if (expectedSig !== razorpay_signature) {
        order.paymentStatus = 'Failed';
        await order.save();
        return res.status(400).json({ message: 'Payment signature verification failed' });
      }

      order.razorpayOrderId = razorpay_order_id;
      order.razorpayPaymentId = razorpay_payment_id;
    } else if (!simulateSuccess) {
      return res.status(400).json({ message: 'Payment confirmation data missing' });
    } else {
      order.razorpayPaymentId = `pay_test_${Date.now()}`;
    }

    order.paymentStatus = 'Paid';
    await order.save();
    await deductStockForItems(order.items);

    return res.json({ order, message: 'Payment verified and order confirmed' });
  } catch (err) {
    return res.status(500).json({ message: 'Payment verification error', error: err.message });
  }
});

router.get('/my', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Could not fetch orders', error: err.message });
  }
});

module.exports = router;
