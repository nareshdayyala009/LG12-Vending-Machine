
const express = require("express");
const router = express.Router();

const {
    createMachine,
    getMachines,
    getMachineById,
    updateMachine,
    deleteMachine,
    refillSlot
} = require("../controllers/machineController");

const {
    protect,
    allowRoles
} = require("../middleware/authMiddleware");

router.post("/", protect, createMachine);
router.get("/", protect, getMachines);
router.get("/:id", protect, getMachineById);
router.put("/:id", protect, updateMachine);
router.delete("/:id", protect, deleteMachine);

router.patch(
    "/:id/slots/:slotNumber/refill",
    protect,
    allowRoles("technician"),
    refillSlot
);

module.exports = router;
