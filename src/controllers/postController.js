const Post = require("../models/Post");
const { successResponse, errorResponse } = require("../utils/apiResponse");

// PUBLIC---------------------------

// GET /api/posts
// Public: paginated, searchable by author/title/tags, orderable
const getAllPublishedPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, author, tags, orderBy } = req.query;

    const filter = { status: "published" };

    // Search by title or tags using MongoDB text index
    if (search) {
      filter.$text = { $search: search };
    }

    // Filter by author username — resolve username to user id
    if (author) {
      const User = require("../models/User");
      const authorUser = await User.findOne({ username: author });
      if (!authorUser) {
        return successResponse(res, 200, "Posts fetched successfully", {
          posts: [],
          pagination: { total: 0, page, limit, pages: 0 },
        });
      }
      filter.author = authorUser._id;
    }

    // Filter by tags
    if (tags) {
      const tagArray = tags.split(",").map((t) => t.trim());
      filter.tags = { $in: tagArray };
    }

    // Ordering
    const sortOptions = {
      like_count: { like_count: -1 },
      comment_count: { comment_count: -1 },
      timestamp: { createdAt: -1 },
    };
    const sort = sortOptions[orderBy] || { createdAt: -1 };

    const total = await Post.countDocuments(filter);
    const posts = await Post.find(filter)
      .populate("author", "first_name last_name username")
      .sort(sort)
      .skip(skip)
      .limit(limit);

    return successResponse(res, 200, "Posts fetched successfully", {
      posts,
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

// GET /api/posts/:id
// Public: single published post with author info
const getPublishedPost = async (req, res, next) => {
  try {
    const Comment = require("../models/Comment");

    const post = await Post.findOne({
      _id: req.params.id,
      status: "published",
    }).populate("author", "first_name last_name username email bio");

    if (!post) {
      return errorResponse(res, 404, "Post not found");
    }

    const comments = await Comment.find({ post: post._id })
      .populate("author", "first_name last_name username")
      .sort({ createdAt: -1 })
      .limit(20);

    return successResponse(res, 200, "Post fetched successfully", {
      post,
      comments,
    });
  } catch (error) {
    next(error);
  }
};

// PRIVATE-------for logged users----------

// POST /api/posts
// Creates a post in draft state
const createPost = async (req, res, next) => {
  try {
    const { title, content, tags, status } = req.body;

    const post = await Post.create({
      title,
      content,
      author: req.user._id,
      tags: tags || [],
      status,
    });

    return successResponse(res, 201, "Post created successfully", { post });
  } catch (error) {
    next(error);
  }
};

// PRIVATE-----post owner only-------

// Helper: find post and verify ownership
const findOwnedPost = async (postId, userId) => {
  const post = await Post.findById(postId);
  if (!post) return { error: "Post not found", status: 404 };
  if (post.author.toString() !== userId.toString())
    return {
      error: "You are not authorised to perform this action",
      status: 403,
    };
  return { post };
};

// PATCH /api/posts/:id
// Owner: edit title, content, tags (draft or published)
const updatePost = async (req, res, next) => {
  try {
    const { error, status, post } = await findOwnedPost(
      req.params.id,
      req.user._id,
    );
    if (error) return errorResponse(res, status, error);

    const { title, content, tags } = req.body;
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (tags !== undefined) post.tags = tags;

    await post.save();

    return successResponse(res, 200, "Post updated successfully", { post });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/posts/:id/publish
// Owner: change state from draft to published
const publishPost = async (req, res, next) => {
  try {
    const { error, status, post } = await findOwnedPost(
      req.params.id,
      req.user._id,
    );
    if (error) return errorResponse(res, status, error);

    if (post.status === "published") {
      return errorResponse(res, 400, "Post is already published");
    }

    post.status = "published";
    await post.save();

    return successResponse(res, 200, "Post published successfully", { post });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/posts/:id
// Owner: delete in draft or published state
const deletePost = async (req, res, next) => {
  try {
    const { error, status, post } = await findOwnedPost(
      req.params.id,
      req.user._id,
    );
    if (error) return errorResponse(res, status, error);

    await post.deleteOne();

    return successResponse(res, 200, "Post deleted successfully");
  } catch (error) {
    next(error);
  }
};

//PRIVATE - owner's own posts---------

// GET /api/users/me/posts
// Owner: list own posts, paginated, filterable by state
const getMyPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { author: req.user._id };

    // Filter by state: draft or published
    if (req.query.status) {
      if (!["draft", "published"].includes(req.query.status)) {
        return errorResponse(res, 400, "Status must be draft or published");
      }
      filter.status = req.query.status;
    }

    const total = await Post.countDocuments(filter);
    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return successResponse(res, 200, "Your posts fetched successfully", {
      posts,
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

module.exports = {
  getAllPublishedPosts,
  getPublishedPost,
  createPost,
  updatePost,
  publishPost,
  deletePost,
  getMyPosts,
};
