const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

const validUser = {
  first_name: "John",
  last_name: "Doe",
  username: "johndoe",
  email: "john@example.com",
  password: "password123",
};

describe("POST /api/auth/signup", () => {
  it("should register a new user and return a token", async () => {
    const res = await request(app).post("/api/auth/signup").send(validUser);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.user.username).toBe("johndoe");
  });

  it("should not register with a duplicate email", async () => {
    await request(app).post("/api/auth/signup").send(validUser);
    const res = await request(app).post("/api/auth/signup").send(validUser);
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("should not register with a duplicate username", async () => {
    await request(app).post("/api/auth/signup").send(validUser);
    const res = await request(app)
      .post("/api/auth/signup")
      .send({
        ...validUser,
        email: "other@example.com",
      });
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("should fail validation with missing fields", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "test@test.com" });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should fail with an invalid email", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, email: "not-an-email" });
    expect(res.statusCode).toBe(400);
  });

  it("should fail with a password shorter than 6 characters", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, password: "123" });
    expect(res.statusCode).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/signup").send(validUser);
  });

  it("should login with valid credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty("token");
  });

  it("should fail with wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: "wrongpassword" });
    expect(res.statusCode).toBe(401);
  });

  it("should fail with non-existent email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "password123" });
    expect(res.statusCode).toBe(401);
  });

  it("should fail with missing credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.statusCode).toBe(400);
  });
});
