const express = require("express");
const notifications = require("../controllers/notificationController");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { notificationsQuery } = require("../validators/notification");

const router = express.Router();

// Every logged-in person (seeker, recruiter or admin) has notifications. Only their own are reachable.
router.use(authenticate);

router.get("/", validate({ query: notificationsQuery }), notifications.list);
router.get("/unread-count", notifications.unreadCount);
router.post("/read-all", notifications.markAllRead);
router.patch("/:id/read", validate({ params: idParams }), notifications.markRead);
router.delete("/:id", validate({ params: idParams }), notifications.remove);

module.exports = router;