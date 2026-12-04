const User = require("../models/User");
const jwt = require("jsonwebtoken");

const createToken = id => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured.");
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};
const publicUser = user => ({
  _id: user._id, name: user.name, email: user.email, role: user.role,
  college: user.college, location: user.location, department: user.department,
  title: user.title, bio: user.bio, skillsToTeach: user.skillsToTeach,
  skillsToLearn: user.skillsToLearn, rating: user.rating, xp: user.xp, isActive: user.isActive,
});

exports.register = async (req, res) => {
  try {
    const { name, email, password, role, college, location, department, title } = req.body;
    if (!String(name || "").trim() || !String(email || "").trim() || !password) return res.status(400).json({ success: false, message: "Name, email and password are required." });
    if (String(password).length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    const normalizedEmail = String(email).trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ success: false, message: "This email is already registered." });
    // Public signup may create a student or teacher, never an administrator.
    const safeRole = ["teacher", "professor"].includes(role) ? "teacher" : "student";
    const user = await User.create({
      name: String(name).trim(), email: normalizedEmail, password, role: safeRole,
      college: college || "", location: location || "", department: department || "",
      title: safeRole === "teacher" ? (title || "Teacher") : "",
    });
    return res.status(201).json({ success: true, message: "Registration successful. Please log in.", data: { token: createToken(user._id), user: publicUser(user) } });
  } catch (error) {
    console.error("Registration error:", error);
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This email is already registered." });
    return res.status(500).json({ success: false, message: "Registration failed. Check server logs." });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required." });
    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select("+password");
    if (!user || !(await user.matchPassword(password))) return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    if (user.isActive === false) return res.status(403).json({ success: false, message: "This account has been deactivated." });
    return res.json({ success: true, message: "Login successful.", data: { token: createToken(user._id), user: publicUser(user) } });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Login failed. Check server configuration." });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password").lean();
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    return res.json({ success: true, data: user, user });
  } catch (error) {
    console.error("Get current user:", error);
    return res.status(500).json({ success: false, message: "Could not verify session." });
  }
};
