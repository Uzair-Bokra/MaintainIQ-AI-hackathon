// const mongoose = require("mongoose");

// // Cached connection so serverless platforms (Vercel) reuse the connection
// // across invocations instead of reconnecting on every request.
// let cached = global._mongooseConn;
// if (!cached) cached = global._mongooseConn = { conn: null, promise: null };

// async function connectDB() {
//   if (cached.conn) return cached.conn;
//   if (!cached.promise) {
//     cached.promise = mongoose.connect(process.env.MONGO_URI).then((m) => {
//       console.log("MongoDB connected");
//       return m;
//     });
//   }
//   try {
//     cached.conn = await cached.promise;
//   } catch (err) {
//     console.error("MongoDB connection error:", err.message);
//     cached.promise = null;
//     throw err;
//   }
//   return cached.conn;
// }

// module.exports = connectDB;

const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
