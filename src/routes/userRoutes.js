const express = require("express");
const router = express.Router();
const { getMyPosts } = require("../controllers/postController");
const { protect } = require("../middlewares/auth");
const {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} = require("../controllers/followController");

// Owner: get own posts (paginated, filterable by state)
router.get("/me/posts", protect, getMyPosts);

// follow || unfollow
router.post("/:id/follow", protect, followUser);
router.delete("/:id/follow", protect, unfollowUser);

// followers & following lists
router.get("/:id/followers", protect, getFollowers);
router.get("/:id/following", protect, getFollowing);

module.exports = router;
