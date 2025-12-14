import express from "express";
import User from "../models/User.js";
import Site from "../models/Site.js";
import jwt from "jsonwebtoken";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

router.get("/health-check", (req, res) => {
  res.send("Hello world");
})

// Register user endpoint
router.post("/register", async (req, res) => {
  try {
    const { firstName, lastName, email, phoneNumber, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      email,
      phoneNumber,
      password,
    });

    // Save user to database
    await user.save();

    // Return success response (excluding password)
    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      message: "Error registering user",
      error: error.message,
    });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email 
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "24h" }
    );

    // Return success response with token
    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Error during login",
      error: error.message,
    });
  }
});

// Update user endpoint
router.put("/update", verifyToken, async (req, res) => {
  try {
    const { 
      firstName, 
      lastName, 
      email, 
      phoneNumber, 
      currentPassword, 
      newPassword,
      longitude,
      latitude 
    } = req.body;
    const userId = req.user.userId;

    // Find user by ID
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update basic information
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phoneNumber) user.phoneNumber = phoneNumber;

    // Update email if provided
    if (email && email !== user.email) {
      // Check if new email already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: "Email already in use" });
      }
      user.email = email;
    }

    // Update password if provided
    if (currentPassword && newPassword) {
      // Verify current password
      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      // Validate new password
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters long" });
      }

      user.password = newPassword;
    }

    // Update location if provided
    if (longitude !== undefined && latitude !== undefined) {
      // Validate coordinates
      if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
        return res.status(400).json({ 
          message: "Invalid coordinates. Longitude must be between -180 and 180, latitude between -90 and 90" 
        });
      }

      user.currentLocation = {
        type: "Point",
        coordinates: [longitude, latitude]
      };
      user.lastLocationUpdate = new Date();
    }

    // Save updated user
    await user.save();

    // Generate new token if email was updated
    let token;
    if (email && email !== user.email) {
      token = jwt.sign(
        { 
          userId: user._id,
          email: user.email 
        },
        process.env.JWT_SECRET || "your-secret-key",
        { expiresIn: "24h" }
      );
    }

    // Return updated user data
    res.json({
      message: "User updated successfully",
      token: token, // Only included if email was updated
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        currentLocation: user.currentLocation,
        lastLocationUpdate: user.lastLocationUpdate
      },
    });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({
      message: "Error updating user",
      error: error.message,
    });
  }
});

// Add site to favorites
router.post("/favorites", verifyToken, async (req, res) => {
  try {
    const { siteId } = req.body;
    const userId = req.user.userId;

    // Validate siteId
    if (!siteId) {
      return res.status(400).json({ message: "Site ID is required" });
    }

    // Check if site exists
    const site = await Site.findById(siteId);
    if (!site) {
      return res.status(404).json({ message: "Site not found" });
    }

    // Find user and update favorites
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if site is already in favorites
    if (user.favoriteSites.includes(siteId)) {
      return res.status(400).json({ message: "Site is already in favorites" });
    }

    // Add site to favorites
    user.favoriteSites.push(siteId);
    await user.save();

    // Get updated favorites with site details
    const updatedUser = await User.findById(userId)
      .populate("favoriteSites", "-__v")
      .select("favoriteSites");

    res.json({
      message: "Site added to favorites successfully",
      favoriteSites: updatedUser.favoriteSites
    });
  } catch (error) {
    console.error("Error adding to favorites:", error);
    
    // Check if error is due to invalid ID format
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid site ID format",
      });
    }

    res.status(500).json({
      message: "Error adding site to favorites",
      error: error.message,
    });
  }
});

// Get user's favorite sites
router.get("/favorites", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find user and populate favorite sites
    const user = await User.findById(userId)
      .populate("favoriteSites", "-__v")
      .select("favoriteSites");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      favoriteSites: user.favoriteSites
    });
  } catch (error) {
    console.error("Error fetching favorites:", error);
    res.status(500).json({
      message: "Error fetching favorite sites",
      error: error.message,
    });
  }
});

// Remove site from favorites
router.delete("/favorites/:siteId", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const siteId = req.params.siteId;

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if site is in favorites
    if (!user.favoriteSites.includes(siteId)) {
      return res.status(400).json({ message: "Site is not in favorites" });
    }

    // Remove site from favorites
    user.favoriteSites = user.favoriteSites.filter(
      (id) => id.toString() !== siteId
    );
    await user.save();

    // Get updated favorites with site details
    const updatedUser = await User.findById(userId)
      .populate("favoriteSites", "-__v")
      .select("favoriteSites");

    res.json({
      message: "Site removed from favorites successfully",
      favoriteSites: updatedUser.favoriteSites
    });
  } catch (error) {
    console.error("Error removing from favorites:", error);
    
    // Check if error is due to invalid ID format
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid site ID format",
      });
    }

    res.status(500).json({
      message: "Error removing site from favorites",
      error: error.message,
    });
  }
});

export default router; 