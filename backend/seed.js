// Run with: npm run seed
// Creates one admin, one technician, and a couple of sample assets so the
// demo has data to show immediately.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("./models/User");
const Asset = require("./models/Asset");
const { generateAssetCode } = require("./utils/helpers");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected. Seeding...");

  const adminEmail = "admin@maintainiq.com";
  const techEmail = "tech@maintainiq.com";

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: "Admin User",
      email: adminEmail,
      password: await bcrypt.hash("Admin@123", 10),
      role: "admin",
    });
    console.log("Created admin:", adminEmail, "/ password: Admin@123");
  } else {
    console.log("Admin already exists:", adminEmail);
  }

  let tech = await User.findOne({ email: techEmail });
  if (!tech) {
    tech = await User.create({
      name: "Sam Technician",
      email: techEmail,
      password: await bcrypt.hash("Tech@123", 10),
      role: "technician",
    });
    console.log("Created technician:", techEmail, "/ password: Tech@123");
  } else {
    console.log("Technician already exists:", techEmail);
  }

  const existingAssets = await Asset.countDocuments();
  if (existingAssets === 0) {
    const sampleAssets = [
      { name: "Classroom Projector 01", category: "Electronics", location: "Room 204" },
      { name: "Central AC Unit", category: "HVAC", location: "Admin Block" },
      { name: "Server Rack A1", category: "IT Infrastructure", location: "Server Room" },
      { name: "Main Water Pump", category: "Plumbing", location: "Basement" },
    ];
    for (const a of sampleAssets) {
      const asset = new Asset({
        assetCode: generateAssetCode(a.category),
        name: a.name,
        category: a.category,
        location: a.location,
        condition: "Good",
        assignedTechnician: tech._id,
      });
      asset.logHistory("Admin User", "Asset registered");
      await asset.save();
      console.log("Created asset:", asset.assetCode, asset.name);
    }
  } else {
    console.log("Assets already exist, skipping sample asset creation.");
  }

  console.log("\nSeed complete. Login with:");
  console.log("  Admin -> admin@maintainiq.com / Admin@123");
  console.log("  Technician -> tech@maintainiq.com / Tech@123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
