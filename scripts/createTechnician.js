require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const connectDB = require("../config/db");

const createTechnician = async () => {
    try {
        const { TECHNICIAN_NAME, TECHNICIAN_EMAIL, TECHNICIAN_PASSWORD } = process.env;

        if (!TECHNICIAN_NAME || !TECHNICIAN_EMAIL || !TECHNICIAN_PASSWORD) {
            throw new Error("Technician environment variables are missing");
        }

        await connectDB();

        const email = TECHNICIAN_EMAIL.toLowerCase().trim();

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log("Technician already exists!");
            return;
        }

        const hashedPassword = await bcrypt.hash(TECHNICIAN_PASSWORD, 10);

        const technician = await User.create({
            name: TECHNICIAN_NAME,
            email,
            password: hashedPassword,
            role: "technician"
        });

        console.log("Technician created successfully!");
        console.log("Email:", technician.email);
        console.log("Role:", technician.role);

    } catch (error) {
        console.error("Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
};

createTechnician();