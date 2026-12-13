import mongoose from 'mongoose';
import { connectDatabase } from '../../shared/config.js';
import { seed } from './seed-data.js';
await connectDatabase();
await seed();
console.log('Synthetic goals, profiles, rubric and submission ready. Existing records preserved.');
await mongoose.disconnect();
