const dotenv = require("dotenv");
dotenv.config();

const app = require("./app");
// const connectDB = require("./src/config/db");
const db = require("./src/config/db");

const PORT = process.env.PORT;

const startServer = async () => {
  // await db.connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
