const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");

let mongoServer;
let tokenA, tokenB, userA, userB;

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

  // Create two users for ownership tests
  const resA = await request(app).post("/api/auth/signup").send({
    first_name: "Alice",
    last_name: "Smith",
    username: "alice",
    email: "alice@example.com",
    password: "password123",
  });
  tokenA = resA.body.data.token;
  userA = resA.body.data.user;

  const resB = await request(app).post("/api/auth/signup").send({
    first_name: "Bob",
    last_name: "Jones",
    username: "bob",
    email: "bob@example.com",
    password: "password123",
  });
  tokenB = resB.body.data.token;
  userB = resB.body.data.user;
});

const createPost = async (token, overrides = {}) => {
  const res = await request(app)
    .post("/api/posts")
    .set("Authorization", `Bearer ${token}`)
    .send({
      title: "Test Post",
      content: "Test content",
      tags: ["test"],
      ...overrides,
    });
  return res.body.data.post;
};

const publishPost = async (token, postId) => {
  return request(app)
    .patch(`/api/posts/${postId}/publish`)
    .set("Authorization", `Bearer ${token}`);
};

describe("POST /api/posts", () => {
  it("should create a post in draft status when logged in", async () => {
    const res = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Hello World", content: "Some content", tags: ["node"] });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.post.status).toBe("draft");
    expect(res.body.data.post.title).toBe("Hello World");
  });

  it("should not create a post without a token", async () => {
    const res = await request(app)
      .post("/api/posts")
      .send({ title: "Hello", content: "Content" });
    expect(res.statusCode).toBe(401);
  });

  it("should fail with missing title", async () => {
    const res = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ content: "No title here" });
    expect(res.statusCode).toBe(400);
  });

  it("should fail with missing content", async () => {
    const res = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "No content here" });
    expect(res.statusCode).toBe(400);
  });
});

describe("PATCH /api/posts/:id/publish", () => {
  it("should allow owner to publish a draft post", async () => {
    const post = await createPost(tokenA);
    const res = await publishPost(tokenA, post._id);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.post.status).toBe("published");
  });

  it("should not allow non-owner to publish a post", async () => {
    const post = await createPost(tokenA);
    const res = await publishPost(tokenB, post._id);
    expect(res.statusCode).toBe(403);
  });

  it("should return 400 if post is already published", async () => {
    const post = await createPost(tokenA);
    await publishPost(tokenA, post._id);
    const res = await publishPost(tokenA, post._id);
    expect(res.statusCode).toBe(400);
  });
});

describe("GET /api/posts", () => {
  beforeEach(async () => {
    const post = await createPost(tokenA, {
      title: "Public Post",
      tags: ["nodejs"],
    });
    await publishPost(tokenA, post._id);
    await createPost(tokenA, { title: "Draft Post" }); // stays draft
  });

  it("should return only published posts", async () => {
    const res = await request(app).get("/api/posts");
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.every((p) => p.status === "published")).toBe(
      true,
    );
  });

  it("should be accessible without a token", async () => {
    const res = await request(app).get("/api/posts");
    expect(res.statusCode).toBe(200);
  });

  it("should paginate results", async () => {
    const res = await request(app).get("/api/posts?page=1&limit=1");
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.length).toBeLessThanOrEqual(1);
    expect(res.body.data.pagination).toHaveProperty("total");
    expect(res.body.data.pagination).toHaveProperty("pages");
  });

  it("should search by title", async () => {
    const res = await request(app).get("/api/posts?search=Public");
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.length).toBeGreaterThan(0);
  });

  it("should filter by author username", async () => {
    const res = await request(app).get("/api/posts?author=alice");
    expect(res.statusCode).toBe(200);
    expect(
      res.body.data.posts.every((p) => p.author.username === "alice"),
    ).toBe(true);
  });

  it("should return empty array for unknown author", async () => {
    const res = await request(app).get("/api/posts?author=nobody");
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts).toHaveLength(0);
  });

  it("should order by like_count", async () => {
    const res = await request(app).get("/api/posts?orderBy=like_count");
    expect(res.statusCode).toBe(200);
  });

  it("should order by timestamp", async () => {
    const res = await request(app).get("/api/posts?orderBy=timestamp");
    expect(res.statusCode).toBe(200);
  });
});

describe("GET /api/posts/:id", () => {
  it("should return a single published post with author and comments", async () => {
    const post = await createPost(tokenA);
    await publishPost(tokenA, post._id);
    const res = await request(app).get(`/api/posts/${post._id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.post).toHaveProperty("author");
    expect(res.body.data).toHaveProperty("comments");
  });

  it("should not return a draft post", async () => {
    const post = await createPost(tokenA);
    const res = await request(app).get(`/api/posts/${post._id}`);
    expect(res.statusCode).toBe(404);
  });

  it("should return 404 for a non-existent post", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/posts/${fakeId}`);
    expect(res.statusCode).toBe(404);
  });
});

describe("PATCH /api/posts/:id", () => {
  it("should allow owner to update a draft post", async () => {
    const post = await createPost(tokenA);
    const res = await request(app)
      .patch(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Updated Title" });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.post.title).toBe("Updated Title");
  });

  it("should allow owner to update a published post", async () => {
    const post = await createPost(tokenA);
    await publishPost(tokenA, post._id);
    const res = await request(app)
      .patch(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Edited Published Post" });
    expect(res.statusCode).toBe(200);
  });

  it("should not allow non-owner to update a post", async () => {
    const post = await createPost(tokenA);
    const res = await request(app)
      .patch(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ title: "Hacked Title" });
    expect(res.statusCode).toBe(403);
  });
});

describe("DELETE /api/posts/:id", () => {
  it("should allow owner to delete a draft post", async () => {
    const post = await createPost(tokenA);
    const res = await request(app)
      .delete(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
  });

  it("should allow owner to delete a published post", async () => {
    const post = await createPost(tokenA);
    await publishPost(tokenA, post._id);
    const res = await request(app)
      .delete(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
  });

  it("should not allow non-owner to delete a post", async () => {
    const post = await createPost(tokenA);
    const res = await request(app)
      .delete(`/api/posts/${post._id}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(403);
  });
});

describe("GET /api/users/me/posts", () => {
  beforeEach(async () => {
    await createPost(tokenA, { title: "Draft One" });
    const pub = await createPost(tokenA, { title: "Published One" });
    await publishPost(tokenA, pub._id);
  });

  it("should return all own posts", async () => {
    const res = await request(app)
      .get("/api/users/me/posts")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.length).toBe(2);
  });

  it("should filter own posts by status=draft", async () => {
    const res = await request(app)
      .get("/api/users/me/posts?status=draft")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.every((p) => p.status === "draft")).toBe(true);
  });

  it("should filter own posts by status=published", async () => {
    const res = await request(app)
      .get("/api/users/me/posts?status=published")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.every((p) => p.status === "published")).toBe(
      true,
    );
  });

  it("should return 401 without a token", async () => {
    const res = await request(app).get("/api/users/me/posts");
    expect(res.statusCode).toBe(401);
  });

  it("should paginate own posts", async () => {
    const res = await request(app)
      .get("/api/users/me/posts?page=1&limit=1")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.posts.length).toBeLessThanOrEqual(1);
  });
});
