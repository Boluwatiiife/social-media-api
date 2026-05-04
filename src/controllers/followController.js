const Follow = require("../models/Follow");
const User = require("../models/User");
const { errorResponse, successResponse } = require("../utils/apiResponse");

// POST /api/users/:id/follow
const followUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentUserId = req.user._id;

    // cannot follow yourself
    if (targetId === currentUserId.toString()) {
      return errorResponse(res, 400, "You cannot follow yourself");
    }

    // check target user exists
    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return errorResponse(res, 404, "User not found");
    }

    // cannot follow the same user more than once
    const existingFollow = await Follow.findOne({
      follower: currentUserId,
      following: targetId,
    });
    if (existingFollow) {
      return errorResponse(res, 409, "You are already following this user");
    }

    await Follow.create({ follower: currentUserId, following: targetId });

    return successResponse(
      res,
      201,
      `You are now following ${targetUser.username}`,
    );
  } catch (error) {
    next(error);
  }
};

// DELETE /api/users/:id/follow
const unfollowUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentUserId = req.user._id;

    // Cannot unfollow yourself
    if (targetId === currentUserId.toString()) {
      return errorResponse(res, 400, "You cannot unfollow yourself");
    }

    const targetUser = await User.findById(targetId);
    const follow = await Follow.findOneAndDelete({
      follower: currentUserId,
      following: targetId,
    });

    if (!follow) {
      return errorResponse(res, 404, "You are not following this user");
    }

    return successResponse(
      res,
      200,
      `You have unfollowed ${targetUser.username}`,
    );
  } catch (error) {
    next(error);
  }
};

// GET /api/users/:id/following
// List of users that :id follows
const getFollowing = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, "User not found");

    const following = await Follow.find({ follower: req.params.id }).populate(
      "following",
      "first_name last_name username bio",
    );

    return successResponse(res, 200, "Following list fetched successfully", {
      user: user.username,
      count: following.length,
      following: following.map((f) => f.following),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/:id/followers
// List of users following :id
const getFollowers = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, "User not found");

    const followers = await Follow.find({ following: req.params.id }).populate(
      "follower",
      "first_name last_name username bio",
    );

    return successResponse(res, 200, "Followers list fetched successfully", {
      here: `list of people following ${user.username}`,
      count: followers.length,
      followers: followers.map((f) => f.follower),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { followUser, unfollowUser, getFollowing, getFollowers };
