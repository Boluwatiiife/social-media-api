const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");

let mongoServer;
let tokenA, tokenB, postId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }

  const resA = await request(app).post("/api/auth/signup").send({
    first_name: "Alice",
    last_name: "A",
    username: "alice",
    email: "alice@example.com",
    password: "password123",
  });
  tokenA = resA.body.data.token;

  const resB = await request(app).post("/api/auth/signup").send({
    first_name: "Bob",
    last_name: "B",
    username: "bob",
    email: "bob@example.com",
    password: "password123",
  });
  tokenB = resB.body.data.token;

  const postRes = await request(app)
    .post("/api/posts")
    .set("Authorization", `Bearer ${tokenA}`)
    .send({ title: "Post to Comment On", content: "Content here", tags: [] });
  postId = postRes.body.data.post._id;

  await request(app)
    .patch(`/api/posts/${postId}/publish`)
    .set("Authorization", `Bearer ${tokenA}`);
});

describe("POST /api/posts/:id/comments", () => {
  it("should allow a logged-in user to comment on a published post", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "Great post!" });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.comment.content).toBe("Great post!");
    expect(res.body.data.comment.author.username).toBe("bob");
  });

  it("should increment comment_count on the post", async () => {
    await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "First comment" });
    const post = await request(app).get(`/api/posts/${postId}`);
    expect(post.body.data.post.comment_count).toBe(1);
  });

  it("should not allow commenting without a token", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .send({ content: "No auth" });
    expect(res.statusCode).toBe(401);
  });

  it("should fail with empty content", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "" });
    expect(res.statusCode).toBe(400);
  });

  it("should return 404 when commenting on a non-existent post", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post(`/api/posts/${fakeId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "Hello" });
    expect(res.statusCode).toBe(404);
  });
});

describe("GET /api/posts/:id/comments", () => {
  beforeEach(async () => {
    await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ content: "Comment from Alice" });
    await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "Comment from Bob" });
  });

  it("should return paginated comments for a published post", async () => {
    const res = await request(app).get(`/api/posts/${postId}/comments`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.comments.length).toBe(2);
    expect(res.body.data.pagination).toHaveProperty("total");
  });

  it("should be accessible without a token", async () => {
    const res = await request(app).get(`/api/posts/${postId}/comments`);
    expect(res.statusCode).toBe(200);
  });

  it("should paginate comments", async () => {
    const res = await request(app).get(
      `/api/posts/${postId}/comments?limit=1&page=1`,
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data.comments.length).toBe(1);
  });
});

describe("DELETE /api/posts/:id/comments/:commentId", () => {
  let commentId;

  beforeEach(async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ content: "To be deleted" });
    commentId = res.body.data.comment._id;
  });

  it("should allow the comment author to delete their comment", async () => {
    const res = await request(app)
      .delete(`/api/posts/${postId}/comments/${commentId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(200);
  });

  it("should decrement comment_count after deletion", async () => {
    await request(app)
      .delete(`/api/posts/${postId}/comments/${commentId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    const post = await request(app).get(`/api/posts/${postId}`);
    expect(post.body.data.post.comment_count).toBe(0);
  });

  it("should not allow a non-author to delete a comment", async () => {
    const res = await request(app)
      .delete(`/api/posts/${postId}/comments/${commentId}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(403);
  });

  it("should return 404 for a non-existent comment", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/posts/${postId}/comments/${fakeId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(404);
  });

  it("should not allow deletion without a token", async () => {
    const res = await request(app).delete(
      `/api/posts/${postId}/comments/${commentId}`,
    );
    expect(res.statusCode).toBe(401);
  });
});
