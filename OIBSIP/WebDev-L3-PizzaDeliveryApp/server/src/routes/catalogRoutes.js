const express = require('express');
const Pizza = require('../models/Pizza');
const InventoryItem = require('../models/InventoryItem');

const router = express.Router();

router.get('/pizzas', async (req, res) => {
  try {
    const pizzas = await Pizza.find({ isAvailable: true }).sort({ createdAt: 1 });
    return res.json({ pizzas });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load pizzas', error: err.message });
  }
});

router.get('/builder-options', async (req, res) => {
  try {
    const items = await InventoryItem.find({}).sort({ category: 1, name: 1 });
    const grouped = {
      bases: items.filter((i) => i.category === 'base'),
      sauces: items.filter((i) => i.category === 'sauce'),
      cheeses: items.filter((i) => i.category === 'cheese'),
      veggies: items.filter((i) => i.category === 'veggie'),
    };
    return res.json(grouped);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load builder options', error: err.message });
  }
});

module.exports = router;
