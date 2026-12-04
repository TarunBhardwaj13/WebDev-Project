const mongoose = require("mongoose");
const User = require("../models/User");

const validRoles = ["student", "teacher", "professor", "admin"];

exports.getDashboardStats = async (req, res) => {
  try {
    const [totalStudents, totalTeachers, totalAdmins, activeUsers, suspendedUsers, totalUsers] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: { $in: ["teacher", "professor"] } }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isActive: { $ne: false }, role: { $ne: "admin" } }),
      User.countDocuments({ isActive: false, role: { $ne: "admin" } }),
      User.countDocuments({ role: { $ne: "admin" } }),
    ]);
    res.json({ success: true, stats: { totalUsers, totalStudents, totalTeachers, totalAdmins, activeUsers, suspendedUsers } });
  } catch (error) {
    console.error("Admin stats:", error);
    res.status(500).json({ success: false, message: "Could not load dashboard statistics." });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { search = "", status = "all", role = "all", page = 1, limit = 100 } = req.query;
    const filter = {};
    if (role && role !== "all") {
      const roles = role === "teacher" ? ["teacher", "professor"] : [role];
      if (!roles.every(value => validRoles.includes(value))) return res.status(400).json({ success: false, message: "Invalid role filter." });
      filter.role = roles.length === 1 ? roles[0] : { $in: roles };
    }
    if (status === "active") filter.isActive = { $ne: false };
    else if (status === "suspended") filter.isActive = false;
    else if (status !== "all" && status !== "") return res.status(400).json({ success: false, message: "Invalid status filter." });

    const term = String(search).trim().slice(0, 80);
    if (term) {
      const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = ["name", "email", "college", "location", "department"].map(field => ({ [field]: { $regex: safe, $options: "i" } }));
    }
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 100));
    const [users, total] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip((currentPage - 1) * pageSize).limit(pageSize).lean(),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, users, pagination: { totalUsers: total, currentPage, totalPages: Math.ceil(total / pageSize), pageSize } });
  } catch (error) {
    console.error("Admin users:", error);
    res.status(500).json({ success: false, message: "Could not load users." });
  }
};

exports.getUserById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
  const user = await User.findById(req.params.id).select("-password").lean();
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  res.json({ success: true, user });
};

exports.toggleUserStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    if (user.role === "admin") return res.status(400).json({ success: false, message: "Admin accounts cannot be suspended." });
    user.isActive = user.isActive === false;
    await user.save();
    res.json({ success: true, message: user.isActive ? "Account activated." : "Account suspended.", user: { _id: user._id, name: user.name, role: user.role, isActive: user.isActive } });
  } catch (error) {
    console.error("Toggle status:", error);
    res.status(500).json({ success: false, message: "Could not update account status." });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!validRoles.includes(role)) return res.status(400).json({ success: false, message: "Invalid role." });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
    if (String(req.user._id) === req.params.id) return res.status(400).json({ success: false, message: "You cannot change your own role." });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    user.role = role;
    await user.save();
    res.json({ success: true, message: "User role updated.", user: { _id: user._id, name: user.name, role: user.role } });
  } catch (error) {
    console.error("Update role:", error);
    res.status(500).json({ success: false, message: "Could not update user role." });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    if (user.role === "admin" || String(user._id) === String(req.user._id)) return res.status(403).json({ success: false, message: "This account cannot be deleted here." });
    await user.deleteOne();
    res.json({ success: true, message: "User deleted." });
  } catch (error) {
    console.error("Delete user:", error);
    res.status(500).json({ success: false, message: "Could not delete user." });
  }
};
