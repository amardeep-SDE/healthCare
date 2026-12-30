// controllers/medicineController.js
import Medicine from "../models/medicineModel.js";
import { findDocByIdOrCode } from "../utils/mongoLookup.js";

const validateMedicineFields = ({ price, originalPrice, stock, requirePrice = false }) => {
  if (requirePrice || price !== undefined) {
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 1) {
      return {
        ok: false,
        message: "Selling price must be at least ₹1 and cannot be negative.",
      };
    }
  }

  if (originalPrice !== undefined && originalPrice !== null && originalPrice !== "") {
    const numericMrp = Number(originalPrice);
    if (!Number.isFinite(numericMrp) || numericMrp < 1) {
      return {
        ok: false,
        message: "MRP / Original price must be at least ₹1 and cannot be negative.",
      };
    }
    if (price !== undefined && numericMrp < Number(price)) {
      return {
        ok: false,
        message: "MRP / Original price cannot be less than Selling price.",
      };
    }
  }

  if (stock !== undefined && stock !== null && stock !== "") {
    const numericStock = Number(stock);
    if (!Number.isFinite(numericStock) || !Number.isInteger(numericStock) || numericStock < 0) {
      return {
        ok: false,
        message: "Stock units must be a whole number of 0 or greater.",
      };
    }
  }

  return { ok: true };
};

// @desc    Get all remedies & care kits
// @route   GET /api/medicines
// @access  Public
export const getMedicines = async (req, res) => {
  try {
    const { category, search } = req.query;
    const query = {};

    if (category && category !== "All") {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tag: { $regex: search, $options: "i" } },
      ];
    }

    const medicines = await Medicine.find(query).sort({ rating: -1 });
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add new remedy to dispensary
// @route   POST /api/medicines
// @access  Doctor
export const addMedicine = async (req, res) => {
  try {
    const { name, category, price, originalPrice, stock, tag, image, description } = req.body || {};

    if (!name || !String(name).trim() || !category) {
      return res.status(400).json({
        message: "Valid medicine name and category are required.",
      });
    }

    const check = validateMedicineFields({ price, originalPrice, stock, requirePrice: true });
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const numericPrice = Math.round(Number(price));
    const hasMrp = originalPrice !== undefined && originalPrice !== null && originalPrice !== "";
    const resolvedMrp = hasMrp ? Math.round(Number(originalPrice)) : numericPrice;
    const numericStock =
      stock !== undefined && stock !== null && stock !== "" ? Number(stock) : 30;

    const newMedicine = new Medicine({
      name: String(name).trim(),
      category,
      price: numericPrice,
      originalPrice: resolvedMrp,
      stock: numericStock,
      inStock: numericStock > 0,
      tag: tag ? String(tag).trim() : "Clinic Remedy",
      image:
        image && String(image).trim()
          ? String(image).trim()
          : "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80",
      description: description
        ? String(description).trim()
        : "Classical homeopathic formulation prepared at Dr. Rashi's Clinic.",
    });

    const saved = await newMedicine.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update remedy details or stock availability
// @route   PATCH /api/medicines/:id
// @access  Doctor
export const updateMedicine = async (req, res) => {
  try {
    const { name, category, price, originalPrice, stock, inStock, tag, image, description } =
      req.body || {};

    const check = validateMedicineFields({ price, originalPrice, stock, requirePrice: false });
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const medicine = await findDocByIdOrCode(Medicine, req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: "Remedy not found" });
    }

    const nextPrice = price !== undefined ? Math.round(Number(price)) : medicine.price;
    const hasIncomingMrp =
      originalPrice !== undefined && originalPrice !== null && originalPrice !== "";
    const nextMrp = hasIncomingMrp
      ? Math.round(Number(originalPrice))
      : originalPrice === ""
        ? nextPrice
        : medicine.originalPrice;

    if (nextMrp && nextMrp < nextPrice) {
      return res.status(400).json({
        message: "MRP / Original price cannot be less than Selling price.",
      });
    }

    if (name !== undefined && String(name).trim()) medicine.name = String(name).trim();
    if (category !== undefined) medicine.category = category;
    medicine.price = nextPrice;
    if (nextMrp !== undefined) medicine.originalPrice = nextMrp;

    if (stock !== undefined && stock !== "") {
      medicine.stock = Number(stock);
      if (typeof inStock !== "boolean") {
        medicine.inStock = medicine.stock > 0;
      }
    }
    if (typeof inStock === "boolean") {
      medicine.inStock = inStock;
      if (inStock && medicine.stock === 0 && stock === undefined) {
        medicine.stock = 10;
      }
    }
    if (tag !== undefined) medicine.tag = String(tag).trim() || "Clinic Remedy";
    if (image !== undefined && String(image).trim()) medicine.image = String(image).trim();
    if (description !== undefined) medicine.description = String(description).trim();

    const updated = await medicine.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a remedy from dispensary
// @route   DELETE /api/medicines/:id
// @access  Doctor
export const deleteMedicine = async (req, res) => {
  try {
    const medicine = await findDocByIdOrCode(Medicine, req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: "Remedy not found" });
    }
    await medicine.deleteOne();
    res.json({ message: "Remedy removed from dispensary", id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
