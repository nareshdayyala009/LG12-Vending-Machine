
const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema({
    slotNumber: {
        type: Number,
        required: true,
        min: 1
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        default: null
    },
    capacity: {
        type: Number,
        required: true,
        min: 1
    },
    currentStock: {
        type: Number,
        default: 0,
        min: 0,
        validate: {
            validator: function (value) {
                return value <= this.capacity;
            },
            message: "Current stock cannot exceed slot capacity"
        }
    }
});

const machineSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        location: {
            type: String,
            required: true,
            trim: true
        },
        slots: {
            type: [slotSchema],
            validate: {
                validator: function (slots) {
                    const numbers = slots.map(slot => slot.slotNumber);
                    return new Set(numbers).size === numbers.length;
                },
                message: "Duplicate slot numbers are not allowed"
            }
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Machine", machineSchema);
