// routes/medicineRoutes.js
import express from "express";
import {
  getMedicines,
  addMedicine,
  updateMedicine,
  deleteMedicine,
} from "../controllers/medicineController.js";
import { protect, doctorOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").get(getMedicines).post(protect, doctorOnly, addMedicine);
router
  .route("/:id")
  .patch(protect, doctorOnly, updateMedicine)
  .delete(protect, doctorOnly, deleteMedicine);

export default router;
