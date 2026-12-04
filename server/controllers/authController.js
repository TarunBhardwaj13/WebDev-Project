const User = require("../models/User");
const jwt = require("jsonwebtoken");

// =====================================
// GENERATE JWT TOKEN
// =====================================

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env file");
  }

  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );
};

// =====================================
// 1. REGISTER USER
// POST /api/auth/register
// =====================================

exports.register = async (req, res) => {
  try {
    let { name, email, password, college, location, department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email aur password zaroori hain.",
      });
    }

    name = String(name).trim();
    email = String(email).trim().toLowerCase();

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password kam se kam 6 characters ka hona chahiye.",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Yeh email pehle se registered hai.",
      });
    }

    // Public registration always creates a normal user.
    // Admin role must be assigned securely by an administrator.
    const user = await User.create({
      name,
      email,
      password,
      role: "user",
      college: college ? String(college).trim() : "",
      location: location ? String(location).trim() : "",
      department: department ? String(department).trim() : "",
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: "Account successfully create ho gaya!",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        location: user.location,
        rating: user.rating,
      },
    });
  } catch (error) {
    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed.",
    });
  }
};

// =====================================
// 2. LOGIN
// POST /api/auth/login
// =====================================

exports.login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email aur password dalein.",
      });
    }

    email = String(email).trim().toLowerCase();

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email ya password galat hai.",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Aapka account suspend kiya gaya hai.",
      });
    }

    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email ya password galat hai.",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        location: user.location,
        rating: user.rating,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Login failed.",
    });
  }
};

// =====================================
// 3. GET LOGGED-IN USER
// GET /api/auth/me
// =====================================

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user information.",
    });
  }
};