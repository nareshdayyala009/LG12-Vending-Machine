
const mongoose = require("mongoose");
const Machine = require("../models/Machine");
const Product = require("../models/Product");

// Helper: clear stock when a slot's product no longer exists
const cleanMachineSlots = async (machine) => {
    let changed = false;

    for (const slot of machine.slots) {
        if (!slot.product && Number(slot.currentStock) !== 0) {
            slot.currentStock = 0;
            changed = true;
        }
    }

    if (changed) {
        await machine.save();
    }

    return machine;
};

// Create machine
const createMachine = async (req, res) => {
    try {
        const { name, location, slots } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof location !== "string" ||
            !location.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid name and location are required"
            });
        }

        if (slots !== undefined && !Array.isArray(slots)) {
            return res.status(400).json({
                success: false,
                message: "Slots must be an array"
            });
        }

        const slotNumbers = (slots || []).map(
            slot => slot.slotNumber
        );

        if (new Set(slotNumbers).size !== slotNumbers.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate slot numbers are not allowed"
            });
        }

        for (const slot of slots || []) {
            const currentStock = slot.currentStock ?? 0;

            if (
                !Number.isInteger(slot.slotNumber) ||
                slot.slotNumber < 1 ||
                !Number.isInteger(slot.capacity) ||
                slot.capacity < 1 ||
                !Number.isInteger(currentStock) ||
                currentStock < 0 ||
                currentStock > slot.capacity
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid slot number, capacity or stock"
                });
            }

            // Empty slots must have zero stock
            if (!slot.product && currentStock !== 0) {
                return res.status(400).json({
                    success: false,
                    message: "An empty slot must have zero stock"
                });
            }

            if (slot.product) {
                if (!mongoose.Types.ObjectId.isValid(slot.product)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid product ID"
                    });
                }

                const productExists = await Product.findById(
                    slot.product
                );

                if (!productExists) {
                    return res.status(404).json({
                        success: false,
                        message: "Product not found"
                    });
                }
            }
        }

        const machine = await Machine.create({
            name: name.trim(),
            location: location.trim(),
            slots: slots || []
        });

        return res.status(201).json({
            success: true,
            message: "Machine created successfully",
            machine
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all machines
const getMachines = async (req, res) => {
    try {
        const machines = await Machine.find().populate("slots.product");

        for (const machine of machines) {
            await cleanMachineSlots(machine);
        }

        return res.status(200).json({
            success: true,
            count: machines.length,
            machines
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get machine by ID
const getMachineById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        const machine = await Machine.findById(id).populate(
            "slots.product"
        );

        if (!machine) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        await cleanMachineSlots(machine);

        return res.status(200).json({
            success: true,
            machine
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update machine
const updateMachine = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        const updates = {};

        if (req.body.name !== undefined) {
            if (
                typeof req.body.name !== "string" ||
                !req.body.name.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid machine name is required"
                });
            }

            updates.name = req.body.name.trim();
        }

        if (req.body.location !== undefined) {
            if (
                typeof req.body.location !== "string" ||
                !req.body.location.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid machine location is required"
                });
            }

            updates.location = req.body.location.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide name or location to update"
            });
        }

        const machine = await Machine.findByIdAndUpdate(
            id,
            updates,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!machine) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Machine updated successfully",
            machine
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete machine
const deleteMachine = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        const machine = await Machine.findByIdAndDelete(id);

        if (!machine) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Machine deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Refill slot (technician only)
const refillSlot = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        const { id, slotNumber } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(id) ||
            !Number.isInteger(Number(slotNumber)) ||
            Number(slotNumber) < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID or slot number"
            });
        }

        if (
            !productId ||
            !mongoose.Types.ObjectId.isValid(productId) ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid productId and positive integer quantity are required"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const machine = await Machine.findById(id);

        if (!machine) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        const slot = machine.slots.find(
            s => s.slotNumber === Number(slotNumber)
        );

        if (!slot) {
            return res.status(404).json({
                success: false,
                message: "Slot not found"
            });
        }

        // If the slot has no product, discard any stale stock
        if (!slot.product) {
            slot.currentStock = 0;
        } else if (slot.product.toString() !== productId) {
            return res.status(400).json({
                success: false,
                message: "Slot already contains a different product"
            });
        }

        const currentStock = Number(slot.currentStock || 0);

        if (currentStock + quantity > slot.capacity) {
            return res.status(400).json({
                success: false,
                message: "Refill exceeds slot capacity"
            });
        }

        slot.product = productId;
        slot.currentStock = currentStock + quantity;

        await machine.save();

        return res.status(200).json({
            success: true,
            message: "Slot refilled successfully",
            slot
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createMachine,
    getMachines,
    getMachineById,
    updateMachine,
    deleteMachine,
    refillSlot
};
