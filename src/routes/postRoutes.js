const express = require("express");
const router = express.Router();
const {
  getAllPublishedPosts,
  getPublishedPost,
  createPost,
  updatePost,
  publishPost,
  deletePost,
} = require("../controllers/postController");
const { protect } = require("../middlewares/auth");
const { postValidator, commentValidator } = require("../utils/validators");
const validate = require("../utils/validate");
const { likePost, unlikePost } = require("../controllers/likeController");
const {
  addComment,
  getPostComments,
  deleteComment,
} = require("../controllers/commentController");

// Public
router.get("/", getAllPublishedPosts);
router.get("/:id", getPublishedPost);

// Private
router.post("/", protect, postValidator, validate, createPost);
router.patch("/:id", protect, updatePost);
router.patch("/:id/publish", protect, publishPost);
router.delete("/:id", protect, deletePost);

// Likes
router.post("/:id/like", protect, likePost);
router.delete("/:id/like", protect, unlikePost);

// Comments
router.post("/:id/comments", protect, commentValidator, validate, addComment);
router.get("/:id/comments", getPostComments);
router.delete("/:id/comments/:commentId", protect, deleteComment);

module.exports = router;
