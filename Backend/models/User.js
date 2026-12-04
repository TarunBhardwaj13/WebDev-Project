const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  level: { type: String, enum: ["Beginner", "Intermediate", "Advanced", "Expert"], default: "Beginner" },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ["student", "teacher", "professor", "admin"], default: "student" },
  isActive: { type: Boolean, default: true },
  college: { type: String, default: "", trim: true },
  location: { type: String, default: "", trim: true },
  learningMode: { type: String, enum: ["Online", "Offline", "Both"], default: "Online" },
  bio: { type: String, default: "", maxlength: 1000 },
  department: { type: String, default: "", trim: true },
  title: { type: String, default: "", trim: true },
  skillsToTeach: [skillSchema],
  skillsToLearn: [skillSchema],
  xp: { type: Number, default: 0 },
  rating: { type: Number, default: 5 },
}, { timestamps: true });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
