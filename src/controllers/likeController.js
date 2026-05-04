const Like = require("../models/Like");
const Post = require("../models/Post");
const { errorResponse, successResponse } = require("../utils/apiResponse");

// POST /api/posts/:id/like
const likePost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    const userId = req.user._id;

    const post = await Post.findOne({ _id: postId, status: "published" });
    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    // cannot like the same post nore than once
    const existingLike = await Like.findOne({ user: userId, post: postId });
    if (existingLike) {
      return errorResponse(res, 409, "You have already liked this post");
    }

    await Like.create({ user: userId, post: postId });

    // increment like_count on the post
    post.like_count += 1;
    await post.save();

    return successResponse(res, 201, "Post liked successfully!", {
      like_count: post.like_count,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/posts/:id/like
const unlikePost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    const userId = req.user._id;

    const post = await Post.findOne({ _id: postId, status: "published" });
    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    const like = await Like.findOneAndDelete({ user: userId, post: postId });
    if (!like) {
      return errorResponse(res, 404, "You have not liked this post");
    }

    // Decrement like_count, never go below 0
    post.like_count = Math.max(0, post.like_count - 1);
    await post.save();

    return successResponse(res, 200, "Post unliked successfully", {
      like_count: post.like_count,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { likePost, unlikePost };
