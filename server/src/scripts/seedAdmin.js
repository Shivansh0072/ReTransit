import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

await mongoose.connect(MONGO_URI);

const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
if (existing) {
  console.log('Admin already exists:', existing.email);
} else {
  const passwordHash = await User.hashPassword(ADMIN_PASSWORD);
  await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, passwordHash, role: 'admin' });
  console.log('Admin created:', ADMIN_EMAIL);
}

await mongoose.disconnect();