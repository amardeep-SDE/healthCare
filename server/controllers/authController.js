// controllers/authController.js
import User from "../models/userModel.js";
import { generateToken } from "../utils/generateToken.js";
import { ensurePatientCase } from "../utils/patientCaseHelper.js";

// @desc    Register a new patient
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User with this email already exists" });
    }

    // Public registration always creates a patient account
    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: "patient",
    });

    if (user) {
      await ensurePatientCase({
        patientId: user._id,
        name: user.name,
        phone: user.phone,
      });

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        token: generateToken(user._id, user.role),
      });
    } else {
      res.status(400).json({ message: "Invalid user data provided" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token (Patient or Doctor)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      if (user.role === "patient") {
        await ensurePatientCase({
          patientId: user._id,
          name: user.name,
          phone: user.phone,
        });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        bloodGroup: user.bloodGroup,
        token: generateToken(user._id, user.role),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.phone = req.body.phone || user.phone;
      if (req.body.age !== undefined) user.age = Number(req.body.age) || user.age;
      user.gender = req.body.gender || user.gender;
      user.bloodGroup = req.body.bloodGroup || user.bloodGroup;
      if (req.body.height !== undefined) user.height = Number(req.body.height) || user.height;
      if (req.body.weight !== undefined) user.weight = Number(req.body.weight) || user.weight;
      if (req.body.address !== undefined) user.address = req.body.address;
      if (req.body.emergencyContact !== undefined) user.emergencyContact = req.body.emergencyContact;

      const updatedUser = await user.save();
      const userObj = updatedUser.toObject();
      delete userObj.password;
      res.json(userObj);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
