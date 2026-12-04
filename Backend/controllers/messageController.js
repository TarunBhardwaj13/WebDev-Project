const mongoose = require("mongoose");
const Message = require("../models/Message");
const Connection = require("../models/Connection");

const hasAcceptedConnection = (a, b) => Connection.exists({ status: "accepted", $or: [{ sender: a, receiver: b }, { sender: b, receiver: a }] });

exports.getConversation = async (req, res) => {
  try {
    const otherId = req.params.userId;
    if (!mongoose.isValidObjectId(otherId)) return res.status(400).json({ success: false, message: "Invalid user." });
    if (!(await hasAcceptedConnection(req.user._id, otherId))) return res.status(403).json({ success: false, message: "Accept a connection request before opening this chat." });
    const messages = await Message.find({ $or: [{ sender: req.user._id, receiver: otherId }, { sender: otherId, receiver: req.user._id }] }).sort({ createdAt: 1 }).limit(300).lean();
    await Message.updateMany({ sender: otherId, receiver: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, messages });
  } catch (error) {
    console.error("Get conversation:", error);
    res.status(500).json({ success: false, message: "Could not load messages." });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, text = "", imageData = "", imageName = "" } = req.body;
    if (!mongoose.isValidObjectId(receiverId)) return res.status(400).json({ success: false, message: "Invalid recipient." });
    if (!String(text).trim() && !imageData) return res.status(400).json({ success: false, message: "Write a message or attach a question photo." });
    if (String(text).length > 5000) return res.status(400).json({ success: false, message: "Message is too long." });
    if (imageData && (!/^data:image\/(png|jpe?g|webp|gif);base64,/.test(imageData) || imageData.length > 6 * 1024 * 1024)) return res.status(413).json({ success: false, message: "Upload a PNG, JPG, WEBP or GIF image up to 4 MB." });
    if (!(await hasAcceptedConnection(req.user._id, receiverId))) return res.status(403).json({ success: false, message: "Chat is available only after the request is accepted." });
    const message = await Message.create({ sender: req.user._id, receiver: receiverId, text: String(text).trim(), imageData, imageName: String(imageName).slice(0, 255) });
    const io = req.app.get("io");
    if (io) io.to(`user:${receiverId}`).emit("new-message", message);
    res.status(201).json({ success: true, message });
  } catch (error) {
    console.error("Send message:", error);
    res.status(500).json({ success: false, message: "Could not send message." });
  }
};
