const mongoose = require('mongoose');

const pizzaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    basePrice: { type: Number, required: true, min: 1 },
    baseName: { type: String, required: true },
    sauceName: { type: String, required: true },
    cheeseName: { type: String, required: true },
    veggies: { type: [String], default: [] },
    imageUrl: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pizza', pizzaSchema);
