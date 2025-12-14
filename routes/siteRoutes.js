import express from "express";
import Site from "../models/Site.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

// Get all sites with pagination, filtering, sorting, and search
router.get("/", verifyToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};

    // Search by name
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: "i" };
    }

    // Filter by type
    if (req.query.type) {
      filter["properties.tourism"] = req.query.type;
    }

    // Filter by amenity
    if (req.query.amenity) {
      filter["properties.amenity"] = req.query.amenity;
    }

    // Filter by wheelchair accessibility
    if (req.query.wheelchair) {
      filter["properties.wheelchair"] = req.query.wheelchair;
    }

    // Filter by cuisine
    if (req.query.cuisine) {
      filter["properties.cuisine"] = req.query.cuisine;
    }

    // Filter by payment options
    if (req.query.payment) {
      filter[`properties.payment.${req.query.payment}`] = "yes";
    }

    // Filter by dietary options
    if (req.query.diet) {
      filter[`properties.diet.${req.query.diet}`] = "yes";
    }

    // Build sort object
    const sort = {};
    if (req.query.sortBy) {
      const sortOrder = req.query.sortOrder === "desc" ? -1 : 1;
      sort[req.query.sortBy] = sortOrder;
    } else {
      // Default sort by name
      sort.name = 1;
    }

    // Get total count of documents with filters
    const total = await Site.countDocuments(filter);

    // Get paginated sites with filters and sorting
    const sites = await Site.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select("-__v"); // Exclude version key

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    // Get available filter options
    const filterOptions = {
      types: await Site.distinct("properties.tourism"),
      amenities: await Site.distinct("properties.amenity"),
      cuisines: await Site.distinct("properties.cuisine"),
      wheelchair: ["yes", "no", "limited"],
      payment: ["cards", "credit_cards", "debit_cards"],
      diet: ["halal", "kosher", "vegan", "vegetarian"],
    };

    res.json({
      sites,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage,
      },
      filters: filterOptions,
    });
  } catch (error) {
    console.error("Error fetching sites:", error);
    res.status(500).json({
      message: "Error fetching sites",
      error: error.message,
    });
  }
});

// Get specific site by ID
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const site = await Site.findById(req.params.id).select("-__v");
    
    if (!site) {
      return res.status(404).json({
        message: "Site not found",
      });
    }

    res.json(site);
  } catch (error) {
    console.error("Error fetching site:", error);
    
    // Check if error is due to invalid ID format
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid site ID format",
      });
    }

    res.status(500).json({
      message: "Error fetching site",
      error: error.message,
    });
  }
});

export default router; 