import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bookmydoc';
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  console.log(`[MongoDB] Connected to ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}
