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

  const resA = await request(app).post("/api/auth/signup").send({
    first_name: "Alice",
    last_name: "A",
    username: "alice",
    email: "alice@example.com",
    password: "password123",
  });
  tokenA = resA.body.data.token;
  userA = resA.body.data.user;

  const resB = await request(app).post("/api/auth/signup").send({
    first_name: "Bob",
    last_name: "B",
    username: "bob",
    email: "bob@example.com",
    password: "password123",
  });
  tokenB = resB.body.data.token;
  userB = resB.body.data.user;
});

describe("POST /api/users/:id/follow", () => {
  it("should allow a user to follow another user", async () => {
    const res = await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it("should not allow a user to follow themselves", async () => {
    const res = await request(app)
      .post(`/api/users/${userA.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(400);
  });

  it("should not allow following the same user twice", async () => {
    await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    const res = await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(409);
  });

  it("should return 404 for a non-existent user", async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post(`/api/users/${fakeId}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(404);
  });

  it("should return 401 without a token", async () => {
    const res = await request(app).post(`/api/users/${userB.id}/follow`);
    expect(res.statusCode).toBe(401);
  });
});

describe("DELETE /api/users/:id/follow", () => {
  beforeEach(async () => {
    await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
  });

  it("should allow a user to unfollow someone they follow", async () => {
    const res = await request(app)
      .delete(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
  });

  it("should return 404 when unfollowing someone not followed", async () => {
    await request(app)
      .delete(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    const res = await request(app)
      .delete(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(404);
  });
});

describe("GET /api/users/:id/following", () => {
  it("should return the list of users a user follows", async () => {
    await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    const res = await request(app)
      .get(`/api/users/${userA.id}/following`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.count).toBe(1);
    expect(res.body.data.following[0].username).toBe("bob");
  });

  it("should return empty when user follows no one", async () => {
    const res = await request(app)
      .get(`/api/users/${userA.id}/following`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.count).toBe(0);
  });
});

describe("GET /api/users/:id/followers", () => {
  it("should return the list of followers", async () => {
    await request(app)
      .post(`/api/users/${userB.id}/follow`)
      .set("Authorization", `Bearer ${tokenA}`);
    const res = await request(app)
      .get(`/api/users/${userB.id}/followers`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.count).toBe(1);
    expect(res.body.data.followers[0].username).toBe("alice");
  });

  it("should return empty when user has no followers", async () => {
    const res = await request(app)
      .get(`/api/users/${userA.id}/followers`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.count).toBe(0);
  });
});
