const mongoose = require("mongoose");
const NODE_ENV = process.env.NODE_ENV;
const MONGO_URI = process.env.MONGO_URI;

const connectDB = function () {
  if (NODE_ENV !== "test") {
    mongoose.connect(MONGO_URI);

    mongoose.connection.on("connected", () => {
      console.log("mongoDB connected successfully!");
    });

    mongoose.connection.on("error", (err) => {
      console.log("error, could not connect to mongoDB");
      return err;
    });
  } else return "could not connect to db";
};

module.exports = { connectDB };
