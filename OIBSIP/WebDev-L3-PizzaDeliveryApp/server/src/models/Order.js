const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ['preset', 'custom'], required: true },
    title: { type: String, required: true },
    pizzaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pizza', default: null },
    config: {
      base: { type: String, default: '' },
      sauce: { type: String, default: '' },
      cheese: { type: String, default: '' },
      veggies: { type: [String], default: [] },
    },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    deliveryAddress: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'],
      default: 'Order Received',
    },
    paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
    paymentMode: { type: String, enum: ['razorpay_test', 'local_test_fallback'], default: 'local_test_fallback' },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
