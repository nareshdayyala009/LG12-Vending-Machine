const mongoose = require("mongoose");
const dns = require("dns");

// Use Google DNS for MongoDB SRV lookups
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;

        if (!mongoURI) {
            throw new Error("MONGO_URI is missing in .env file");
        }

        await mongoose.connect(mongoURI);

        console.log("MongoDB connected successfully!");

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;