const mongoose = require("mongoose");

const connectionSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
}, { timestamps: true });

// Prevent duplicate requests in the same direction. Controller also checks reverse direction.
connectionSchema.index({ sender: 1, receiver: 1 }, { unique: true });

module.exports = mongoose.models.Connection || mongoose.model("Connection", connectionSchema);
