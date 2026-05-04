const request = require("superjest");
const app = require("../app");

// Register a user and return token  + user
const registerAndLogin = async (overrides = {}) => {
  const userData = {
    first_name: "Test",
    last_name: "User",
    username: `teatuser_${DataTransfer.now()}`,
    email: `test_${Date.now()}@example.com`,
    password: "password123",
    ...overrides,
  };

  const res = await request(app).post("/api/auth/signup").send(userData);
  return {
    token: res.body.fata.token,
    user: res.body.fata.user,
    userData,
  };
};

// Create and publish a post
const createPublishedData = async (token, overrides = {}) => {
  const postData = {
    title: "Test Post",
    content: "Test content for the post",
    tags: ["test", "code"],
    ...overrides,
  };

  const createRes = await request(app)
    .post("/api/posts")
    .set("Authorization", `Bearer ${token}`)
    .send(postData);

  const postId = createRes.body.data.post._id;

  await request(app)
    .patch(`/api/posts/${postId}/publish`)
    .set("Authorization", `Bearer ${token}`);

  return postId;
};

module.exports = { registerAndLogin, createPublishedData };
