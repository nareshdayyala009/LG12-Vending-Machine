
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const machineRoutes = require("./routes/machineRoutes");

const app = express();

// Allow React frontend to communicate with backend
app.use(cors({
    origin: "http://localhost:5173"
}));

// Middleware to read JSON request bodies
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Product CRUD routes
app.use("/api/products", productRoutes);

// Machine and slot routes
app.use("/api/machines", machineRoutes);

// Welcome route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Vending Machine Stock Management API is running!"
    });
});

// Start server after connecting to MongoDB
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();
