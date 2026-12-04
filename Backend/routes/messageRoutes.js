const router = require("express").Router();
const { protect, allowRoles } = require("../middleware/authMiddleware");
const { getConversation, sendMessage } = require("../controllers/messageController");
router.use(protect, allowRoles("student", "teacher", "professor"));
router.get("/:userId", getConversation);
router.post("/", sendMessage);
module.exports = router;
