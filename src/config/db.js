const mongoose = require("mongoose");
const MONGO_URI = process.env.MONGO_URI;

const connectDB = function () {
  mongoose.connect(MONGO_URI);

  mongoose.connection.on("connected", () => {
    console.log(`MongoDB connected just fine!`);
  });

  mongoose.connection.on("error", (err) => {
    console.log("error, could not connect to mongoDB");
    return err;
  });
};

module.exports = connectDB;
