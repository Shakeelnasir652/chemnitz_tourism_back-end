import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Site from "../models/Site.js";

// Load environment variables
dotenv.config();

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/databases-and-web-project")
  .then(() => {
    console.log("Connected to MongoDB");
    importData();
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  });

export async function importData() {
  try {
    // Read the GeoJSON file
    const filePath = path.join(__dirname, "../data/chemnitz.geojson");
    const rawData = fs.readFileSync(filePath, "utf8");
    const data = JSON.parse(rawData);

    // Clear existing data
    await Site.deleteMany({});
    console.log("Cleared existing data");

    // Transform and insert the data
    const sites = data.features.map((feature) => ({
      osmId: feature.id,
      name: feature.properties.name || "Unnamed Site",
      type: feature.type,
      properties: {
        ...feature.properties,
        address: {
          city: feature.properties["addr:city"],
          country: feature.properties["addr:country"],
          housenumber: feature.properties["addr:housenumber"],
          postcode: feature.properties["addr:postcode"],
          street: feature.properties["addr:street"],
          suburb: feature.properties["addr:suburb"],
        },
        payment: {
          cards: feature.properties["payment:cards"],
          credit_cards: feature.properties["payment:credit_cards"],
          debit_cards: feature.properties["payment:debit_cards"],
        },
        diet: {
          halal: feature.properties["diet:halal"],
          kosher: feature.properties["diet:kosher"],
          vegan: feature.properties["diet:vegan"],
          vegetarian: feature.properties["diet:vegetarian"],
        },
      },
      geometry: feature.geometry,
    }));

    // Insert the data
    await Site.insertMany(sites);
    console.log(`Successfully imported ${sites.length} sites`);

    // Disconnect from MongoDB
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  } catch (error) {
    console.error("Error importing data:", error);
    process.exit(1);
  }
} 