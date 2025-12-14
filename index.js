import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import userRoutes from "./routes/userRoutes.js";
import siteRoutes from "./routes/siteRoutes.js";
import { importData } from "./scripts/importData.js";

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// MongoDB Connection
mongoose
  .connect(
    process.env.MONGODB_URI ||
      "mongodb://localhost:27017/databases-and-web-project"
  )
  .then(() => {
    importData();
    console.log("Connected to MongoDB");
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
  });

// Middleware for parsing JSON bodies
app.use(express.json());

// Routes
app.use("/api/users", userRoutes);
app.use("/api/sites", siteRoutes);

// Basic route
app.get("/", (req, res) => {
  res.json({ message: "Welcome to the Express.js server!" });
});

// Start the server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
