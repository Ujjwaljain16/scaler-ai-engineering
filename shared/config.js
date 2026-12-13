import 'dotenv/config';
import mongoose from 'mongoose';
mongoose.set('bufferCommands', false);
export async function connectDatabase() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
}
