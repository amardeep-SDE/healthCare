// controllers/medicineController.js
import Medicine from "../models/medicineModel.js";
import { findDocByIdOrCode } from "../utils/mongoLookup.js";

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
    const numericPrice = Number(price);

    if (!name || !String(name).trim() || !category || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({
        message: "Valid medicine name, category, and positive price are required.",
      });
    }

    const numericStock = Number.isFinite(Number(stock)) ? Math.max(0, Number(stock)) : 30;
    const newMedicine = new Medicine({
      name: String(name).trim(),
      category,
      price: numericPrice,
      originalPrice: Number(originalPrice) > numericPrice ? Number(originalPrice) : Math.round(numericPrice * 1.15),
      stock: numericStock,
      inStock: numericStock > 0,
      tag: tag ? String(tag).trim() : "Clinic Remedy",
      image:
        image && String(image).trim()
          ? String(image).trim()
          : "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80",
      description: description ? String(description).trim() : "Classical homeopathic formulation prepared at Dr. Rashi's Clinic.",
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
    const { name, category, price, originalPrice, stock, inStock, tag, image, description } = req.body || {};

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ message: "Price must be a positive number." });
      }
    }

    if (stock !== undefined) {
      const numericStock = Number(stock);
      if (!Number.isFinite(numericStock) || numericStock < 0) {
        return res.status(400).json({ message: "Stock cannot be negative." });
      }
    }

    const medicine = await findDocByIdOrCode(Medicine, req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: "Remedy not found" });
    }

    if (name !== undefined && String(name).trim()) medicine.name = String(name).trim();
    if (category !== undefined) medicine.category = category;
    if (price !== undefined) {
      medicine.price = Number(price);
      if (originalPrice === undefined && (!medicine.originalPrice || medicine.originalPrice < medicine.price)) {
        medicine.originalPrice = Math.round(medicine.price * 1.15);
      }
    }
    if (originalPrice !== undefined && Number(originalPrice) > 0) {
      medicine.originalPrice = Number(originalPrice);
    }
    if (stock !== undefined) {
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
