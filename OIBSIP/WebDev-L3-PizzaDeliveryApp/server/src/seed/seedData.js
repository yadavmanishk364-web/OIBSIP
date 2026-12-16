require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDatabase = require('../config/db');
const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const Pizza = require('../models/Pizza');

const INVENTORY_ITEMS = [
  { name: 'Classic Hand-Tossed', category: 'base', quantity: 45, price: 120 },
  { name: 'Thin Crust', category: 'base', quantity: 16, price: 130 },
  { name: 'Cheese Burst Crust', category: 'base', quantity: 35, price: 170 },
  { name: 'Whole Wheat Base', category: 'base', quantity: 28, price: 140 },
  { name: 'Multigrain Pan Base', category: 'base', quantity: 30, price: 150 },

  { name: 'San Marzano Tomato', category: 'sauce', quantity: 50, price: 35 },
  { name: 'Spicy Arrabbiata', category: 'sauce', quantity: 40, price: 40 },
  { name: 'Creamy Alfredo', category: 'sauce', quantity: 14, price: 45 },
  { name: 'Smoky Barbecue', category: 'sauce', quantity: 32, price: 45 },
  { name: 'Basil Pesto', category: 'sauce', quantity: 25, price: 50 },

  { name: 'Mozzarella Blend', category: 'cheese', quantity: 60, price: 65 },
  { name: 'Cheddar & Mozzarella', category: 'cheese', quantity: 38, price: 75 },
  { name: 'Vegan Cashew Cheese', category: 'cheese', quantity: 24, price: 85 },

  { name: 'Red Onions', category: 'veggie', quantity: 55, price: 25 },
  { name: 'Green Bell Peppers', category: 'veggie', quantity: 48, price: 25 },
  { name: 'Black Olives', category: 'veggie', quantity: 34, price: 35 },
  { name: 'Sweet Corn', category: 'veggie', quantity: 42, price: 25 },
  { name: 'Jalapenos', category: 'veggie', quantity: 36, price: 30 },
  { name: 'Button Mushrooms', category: 'veggie', quantity: 29, price: 35 },
];

const PIZZAS = [
  {
    name: 'Margherita Classic',
    description: 'Hand-tossed crust layered with ripe tomato sauce and melted mozzarella.',
    basePrice: 249,
    baseName: 'Classic Hand-Tossed',
    sauceName: 'San Marzano Tomato',
    cheeseName: 'Mozzarella Blend',
    veggies: ['Basil Pesto'],
  },
  {
    name: 'Garden Harvest',
    description: 'Crisp bell peppers, sweet corn, red onions, and black olives on a wheat base.',
    basePrice: 299,
    baseName: 'Whole Wheat Base',
    sauceName: 'San Marzano Tomato',
    cheeseName: 'Mozzarella Blend',
    veggies: ['Red Onions', 'Green Bell Peppers', 'Black Olives', 'Sweet Corn'],
  },
  {
    name: 'Fiery Peri-Peri & Jalapeno',
    description: 'Spiced arrabbiata base topped with jalapenos, mushrooms, and cheddar blend.',
    basePrice: 329,
    baseName: 'Thin Crust',
    sauceName: 'Spicy Arrabbiata',
    cheeseName: 'Cheddar & Mozzarella',
    veggies: ['Jalapenos', 'Button Mushrooms', 'Red Onions'],
  },
  {
    name: 'Smoky BBQ & Corn',
    description: 'Smoky barbecue sauce with roasted corn, onions, and rich cheese burst crust.',
    basePrice: 359,
    baseName: 'Cheese Burst Crust',
    sauceName: 'Smoky Barbecue',
    cheeseName: 'Cheddar & Mozzarella',
    veggies: ['Sweet Corn', 'Red Onions'],
  },
];

async function runSeed() {
  await connectDatabase();

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'Kitchen Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash('AdminPassword123', 10),
      role: 'admin',
      isVerified: true,
    });
    console.log(`Seeded admin account: ${adminEmail} (password: AdminPassword123)`);
  }

  for (const item of INVENTORY_ITEMS) {
    await InventoryItem.findOneAndUpdate(
      { name: item.name },
      { $setOnInsert: item },
      { upsert: true, new: true }
    );
  }

  for (const pizza of PIZZAS) {
    await Pizza.findOneAndUpdate(
      { name: pizza.name },
      { $setOnInsert: pizza },
      { upsert: true, new: true }
    );
  }

  console.log('Seed completed.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
