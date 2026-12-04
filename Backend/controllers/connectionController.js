const mongoose = require("mongoose");
const User = require("../models/User");
const Connection = require("../models/Connection");

exports.discoverUsers = async (req, res) => {
  try {
    const role = req.query.role;
    const filter = { _id: { $ne: req.user._id }, role: { $in: role === "student" ? ["student"] : role === "teacher" ? ["teacher", "professor"] : ["student", "teacher", "professor"] }, isActive: { $ne: false } };
    const search = String(req.query.search || "").trim().slice(0, 80);
    if (search) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = ["name", "college", "department", "title"].map(field => ({ [field]: { $regex: safe, $options: "i" } }));
    }
    const users = await User.find(filter).select("name role college location department title bio skillsToTeach skillsToLearn rating").sort({ name: 1 }).limit(60).lean();
    const ids = users.map(u => u._id);
    const connections = await Connection.find({ $or: [{ sender: req.user._id, receiver: { $in: ids } }, { receiver: req.user._id, sender: { $in: ids } }] }).lean();
    const statusMap = {};
    connections.forEach(c => {
      const other = String(c.sender) === String(req.user._id) ? c.receiver : c.sender;
      statusMap[String(other)] = { status: c.status, isSender: String(c.sender) === String(req.user._id), requestId: c._id };
    });
    res.json({ success: true, users: users.map(u => ({ ...u, connection: statusMap[String(u._id)] || null })) });
  } catch (error) {
    console.error("Discover users:", error);
    res.status(500).json({ success: false, message: "Could not load people." });
  }
};

exports.sendConnectionRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    if (!mongoose.isValidObjectId(receiverId)) return res.status(400).json({ success: false, message: "Invalid recipient." });
    if (String(receiverId) === String(req.user._id)) return res.status(400).json({ success: false, message: "You cannot connect with yourself." });
    const recipient = await User.findOne({ _id: receiverId, isActive: { $ne: false }, role: { $in: ["student", "teacher", "professor"] } });
    if (!recipient) return res.status(404).json({ success: false, message: "This account is unavailable." });
    let connection = await Connection.findOne({ $or: [{ sender: req.user._id, receiver: receiverId }, { sender: receiverId, receiver: req.user._id }] });
    if (connection) {
      if (connection.status === "rejected" && String(connection.sender) === String(req.user._id)) {
        connection.status = "pending";
        await connection.save();
      } else return res.status(409).json({ success: false, message: connection.status === "accepted" ? "You are already connected." : "A connection request already exists." });
    } else connection = await Connection.create({ sender: req.user._id, receiver: receiverId, status: "pending" });
    res.status(201).json({ success: true, message: "Connection request sent.", connection });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A connection request already exists." });
    console.error("Send connection:", error);
    res.status(500).json({ success: false, message: "Could not send connection request." });
  }
};

exports.getMyConnections = async (req, res) => {
  try {
    const records = await Connection.find({ status: "accepted", $or: [{ sender: req.user._id }, { receiver: req.user._id }] }).sort({ updatedAt: -1 }).lean();
    const ids = records.map(c => String(c.sender) === String(req.user._id) ? c.receiver : c.sender);
    const users = await User.find({ _id: { $in: ids }, isActive: { $ne: false } }).select("name email role college location title").lean();
    const map = new Map(users.map(u => [String(u._id), u]));
    const connections = records.map(c => ({ ...c, user: map.get(String(c.sender) === String(req.user._id) ? String(c.receiver) : String(c.sender)) })).filter(c => c.user);
    res.json({ success: true, connections });
  } catch (error) {
    console.error("Get connections:", error);
    res.status(500).json({ success: false, message: "Could not load your connections." });
  }
};

exports.getMyRequests = async (req, res) => {
  try {
    const [sent, received] = await Promise.all([
      Connection.find({ sender: req.user._id }).populate("receiver", "name email role college title").sort({ createdAt: -1 }),
      Connection.find({ receiver: req.user._id }).populate("sender", "name email role college title").sort({ createdAt: -1 }),
    ]);
    res.json({ success: true, sent, received });
  } catch (error) {
    console.error("Get connection requests:", error);
    res.status(500).json({ success: false, message: "Could not load connection requests." });
  }
};

exports.respondToConnection = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status)) return res.status(400).json({ success: false, message: "Choose accepted or rejected." });
    const connection = await Connection.findOne({ _id: req.params.id, receiver: req.user._id, status: "pending" });
    if (!connection) return res.status(404).json({ success: false, message: "Pending request not found." });
    connection.status = status;
    await connection.save();
    res.json({ success: true, message: `Request ${status}.`, connection });
  } catch (error) {
    console.error("Respond connection:", error);
    res.status(500).json({ success: false, message: "Could not update this request." });
  }
};
