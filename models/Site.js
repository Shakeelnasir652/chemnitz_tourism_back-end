import mongoose from "mongoose";

const siteSchema = new mongoose.Schema(
  {
    osmId: {
      type: String,
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["Feature"],
      required: true,
    },
    properties: {
      landuse: String,
      museum: String,
      operator: String,
      tourism: String,
      website: String,
      wheelchair: String,
      wikidata: String,
      alt_name: String,
      email: String,
      phone: String,
      fax: String,
      fee: String,
      opening_hours: String,
      wikipedia: String,
      amenity: String,
      building: String,
      cuisine: String,
      indoor_seating: String,
      outdoor_seating: String,
      smoking: String,
      takeaway: String,
      payment: {
        cards: String,
        credit_cards: String,
        debit_cards: String,
      },
      diet: {
        halal: String,
        kosher: String,
        vegan: String,
        vegetarian: String,
      },
      address: {
        city: String,
        country: String,
        housenumber: String,
        postcode: String,
        street: String,
        suburb: String,
      },
    },
    geometry: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: function(v) {
            return v.length === 2 && 
                   v[0] >= -180 && v[0] <= 180 && 
                   v[1] >= -90 && v[1] <= 90;
          },
          message: "Coordinates must be [longitude, latitude] within valid ranges"
        }
      }
    }
  },
  {
    timestamps: true,
  }
);

// Create a 2dsphere index for geospatial queries
siteSchema.index({ "geometry.coordinates": "2dsphere" });

const Site = mongoose.model("Site", siteSchema);

export default Site; 