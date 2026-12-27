require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
require("dotenv").config();

const createAdmin = async () => {
  try {
    const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Missing required admin environment variables.");
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error("Admin password must be at least 12 characters.");
    }

    await mongoose.connect(MONGODB_URI);

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const existingUser = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase()
    });

    if (existingUser) {
      existingUser.name = ADMIN_NAME;
      existingUser.password = hashedPassword;
      existingUser.role = "admin";
      await existingUser.save();

      console.log("Existing account promoted to admin.");
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL.toLowerCase(),
        password: hashedPassword,
        role: "admin"
      });

      console.log("Admin account created successfully.");
    }
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();