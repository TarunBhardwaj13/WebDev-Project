const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, trim: true, maxlength: 5000, default: "" },
  imageData: { type: String, default: "", maxlength: 6 * 1024 * 1024 },
  imageName: { type: String, default: "", maxlength: 255 },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

messageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });
module.exports = mongoose.models.Message || mongoose.model("Message", messageSchema);
