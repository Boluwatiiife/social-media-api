const mongoose = require("mongoose");
const MONGO_URI = process.env.MONGO_URI;

// create a global cache
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
  };
}

const connectDB = async function () {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGO_URI, {
      bufferCommands: false,
    });
  }
  cached.conn = await cached.promise;
  console.log("MongoDB connected successfully!");
  return cached.conn;
};

module.exports = connectDB;
