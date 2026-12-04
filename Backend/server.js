require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("./models/User");

const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173").split(",").map(value => value.trim());
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

const io = new Server(server, { cors: corsOptions, maxHttpBufferSize: 8e6 });
app.set("io", io);

// Socket authentication is optional for legacy meeting-room sockets. A supplied
// token must be valid; only authenticated sockets can join their private inbox.
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    if (!process.env.JWT_SECRET) return next(new Error("Authentication is not configured."));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("_id isActive");
    if (!user || user.isActive === false) return next(new Error("Unauthorized"));
    socket.userId = String(user._id);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", socket => {
  if (socket.userId) socket.join(`user:${socket.userId}`);
  // Existing meeting-room events are retained for the project's meeting feature.
  socket.on("join-room", (roomId, userId) => {
    if (typeof roomId !== "string" || roomId.length > 120) return;
    socket.join(roomId);
    socket.to(roomId).emit("user-connected", socket.userId || userId);
  });
  socket.on("draw-stroke", ({ roomId, strokeData } = {}) => {
    if (typeof roomId === "string") socket.to(roomId).emit("draw-stroke", strokeData);
  });
  socket.on("clear-canvas", ({ roomId } = {}) => {
    if (typeof roomId === "string") socket.to(roomId).emit("clear-canvas");
  });
  socket.on("send-room-message", ({ roomId, message } = {}) => {
    if (typeof roomId === "string" && message) socket.to(roomId).emit("receive-room-message", message);
  });
});

app.get("/", (req, res) => res.json({ success: true, message: "Learn Unique API is running." }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/matches", require("./routes/matchRoutes"));
app.use("/api/connections", require("./routes/connectionRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));
app.use("/api/requests", require("./routes/requestRoutes"));
app.use("/api/sessions", require("./routes/sessionRoutes"));
app.use("/api/resources", require("./resources/resourceRoutes"));

app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((error, req, res, next) => {
  console.error("Unhandled API error:", error);
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({ success: false, message: error.message || "Internal server error." });
});

async function migrateLegacyRoles() {
  // Earlier builds used "user" for regular accounts. Normalize those records.
  const result = await User.updateMany({ role: "user" }, { $set: { role: "student" } });
  if (result.modifiedCount) console.log(`✅ Migrated ${result.modifiedCount} legacy user account(s) to student role.`);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("ℹ️ ADMIN_EMAIL/ADMIN_PASSWORD not configured; admin seed skipped.");
    return;
  }
  let admin = await User.findOne({ email });
  if (!admin) {
    await User.create({ name: "Learn Unique Admin", email, password, role: "admin", isActive: true });
    console.log(`✅ Admin account created: ${email}`);
  } else if (admin.role !== "admin") {
    admin.role = "admin";
    admin.isActive = true;
    await admin.save();
    console.log(`✅ Existing account promoted to admin: ${email}`);
  }
}

const PORT = Number(process.env.PORT) || 5000;
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is missing. Configure server/.env using server/.env.example.");
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET is missing. Configure server/.env.");
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB connected.");
    await migrateLegacyRoles();
    await seedAdmin();
    server.listen(PORT, () => console.log(`🚀 Learn Unique API listening on http://localhost:${PORT}`));
  })
  .catch(error => {
    console.error("❌ MongoDB connection failed:", error.message);
    process.exit(1);
  });
