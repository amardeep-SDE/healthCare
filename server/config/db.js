// config/db.js
import mongoose from "mongoose";
import User from "../models/userModel.js";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    await User.syncIndexes().catch((idxErr) => {
      console.warn(`⚠️ User index sync warning: ${idxErr.message}`);
    });
  } catch (error) {
    console.error(`⚠️ MongoDB Connection Warning: ${error.message}`);
    console.log("ℹ️ Server running with in-memory / local state fallback if DB is unreachable.");
  }
};

export default connectDB;
