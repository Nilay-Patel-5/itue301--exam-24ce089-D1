require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const SEED_HUBS = [
  {
    name: 'Anand Central Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad West Hub',
    city: 'Ahmedabad',
    pincode: '380015',
    isOperational: true,
  },
  {
    name: 'Surat Ring Road Hub',
    city: 'Surat',
    pincode: '395002',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined in .env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  for (const hub of SEED_HUBS) {
    await Hub.findOneAndUpdate(
      { name: hub.name, pincode: hub.pincode },
      hub,
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${SEED_HUBS.length} hubs (including non-operational hub)`);

  const agentPassword = await bcrypt.hash('Agent@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.com' },
    {
      name: 'SwiftParcel Agent',
      email: 'agent@swiftparcel.com',
      password: agentPassword,
      phone: '9876500001',
      role: 'agent',
    },
    { upsert: true, new: true, runValidators: true }
  );

  const customerPassword = await bcrypt.hash('Customer@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'customer@swiftparcel.com' },
    {
      name: 'Demo Customer',
      email: 'customer@swiftparcel.com',
      password: customerPassword,
      phone: '9876500002',
      role: 'customer',
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log('Seeded demo agent (agent@swiftparcel.com / Agent@123) and customer (customer@swiftparcel.com / Customer@123)');
  await mongoose.disconnect();
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
