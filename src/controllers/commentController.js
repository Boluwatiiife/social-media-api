const Comment = require("../models/Comment");
const Post = require("../models/Post");
const { successResponse, errorResponse } = require("../utils/apiResponse");

// POST /api/posts/:id/comments
const addComment = async (req, res, next) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      status: "published",
    });
    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    const comment = await Comment.create({
      content: req.body.content,
      author: req.user._id,
      post: post._id,
    });

    // Increment comment_count on the post
    post.comment_count += 1;
    await post.save();

    await comment.populate("author", "first_name last_name username");

    return successResponse(res, 201, "Comment added successfully", { comment });
  } catch (error) {
    next(error);
  }
};

// GET /api/posts/:id/comments
// Public: anyone can read comments on a published post
const getPostComments = async (req, res, next) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      status: "published",
    });
    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const total = await Comment.countDocuments({ post: post._id });
    const comments = await Comment.find({ post: post._id })
      .populate("author", "first_name last_name username")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return successResponse(res, 200, "Comments fetched successfully", {
      comments,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/posts/:id/comments/:commentId
// Only the comment author can delete their own comment
const deleteComment = async (req, res, next) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      status: "published",
    });
    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return errorResponse(res, 404, "Comment not found");
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return errorResponse(
        res,
        403,
        "You are not authorised to delete this comment",
      );
    }

    await comment.deleteOne();

    // Decrement comment_count, never go below 0
    post.comment_count = Math.max(0, post.comment_count - 1);
    await post.save();

    return successResponse(res, 200, "Comment deleted successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = { addComment, getPostComments, deleteComment };
