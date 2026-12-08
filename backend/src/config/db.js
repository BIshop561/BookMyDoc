import mongoose from 'mongoose';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function connectDB({ retries = 10, delayMs = 1500 } = {}) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bookmydoc';
  mongoose.set('strictQuery', true);

  let lastError;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`[MongoDB] Connected to ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (err) {
      lastError = err;
      console.warn(
        `[MongoDB] Connection attempt ${attempt}/${retries} failed (${err.message}). Retrying in ${delayMs}ms...`
      );
      if (attempt < retries) {
        await sleep(delayMs);
      }
    }
  }

  throw lastError;
}
