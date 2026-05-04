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
    .send({ title: "Likeable Post", content: "Content here", tags: [] });
  postId = postRes.body.data.post._id;

  await request(app)
    .patch(`/api/posts/${postId}/publish`)
    .set("Authorization", `Bearer ${tokenA}`);
});

describe("POST /api/posts/:id/like", () => {
  it("should allow a logged-in user to like a published post", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(201);
    expect(res.body.data.like_count).toBe(1);
  });

  it("should not allow liking the same post twice", async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    const res = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(409);
  });

  it("should not allow liking without a token", async () => {
    const res = await request(app).post(`/api/posts/${postId}/like`);
    expect(res.statusCode).toBe(401);
  });

  it("should return 404 for a non-existent post", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post(`/api/posts/${fakeId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(404);
  });
});

describe("DELETE /api/posts/:id/like", () => {
  beforeEach(async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
  });

  it("should allow a user to unlike a post they liked", async () => {
    const res = await request(app)
      .delete(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.like_count).toBe(0);
  });

  it("should return 404 when unliking a post not previously liked", async () => {
    await request(app)
      .delete(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    const res = await request(app)
      .delete(`/api/posts/${postId}/like`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(404);
  });

  it("should not allow unliking without a token", async () => {
    const res = await request(app).delete(`/api/posts/${postId}/like`);
    expect(res.statusCode).toBe(401);
  });
});
