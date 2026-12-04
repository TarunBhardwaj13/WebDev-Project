const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ success: false, message: "Please log in to continue." });
    if (!process.env.JWT_SECRET) return res.status(500).json({ success: false, message: "JWT_SECRET is not configured." });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ success: false, message: "Account not found. Please log in again." });
    if (user.isActive === false) return res.status(403).json({ success: false, message: "Your account is inactive." });
    req.user = user;
    next();
  } catch (error) {
    if (["JsonWebTokenError", "TokenExpiredError"].includes(error.name)) return res.status(401).json({ success: false, message: "Your session is invalid or expired. Please log in again." });
    console.error("Authentication middleware:", error);
    return res.status(500).json({ success: false, message: "Authentication failed." });
  }
};

const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ success: false, message: "You do not have permission to access this resource." });
  next();
};
const adminOnly = allowRoles("admin");
const studentOnly = allowRoles("student");
module.exports = { protect, allowRoles, adminOnly, studentOnly };
