// routes/medicineRoutes.js
import express from "express";
import { getMedicines, addMedicine } from "../controllers/medicineController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").get(getMedicines).post(protect, doctorOnly, addMedicine);

export default router;
