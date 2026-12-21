import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import { connectDatabase } from "../src/config/database.js";
import Incident from "../src/models/Incident.js";
import Resource from "../src/models/Resource.js";
import User from "../src/models/User.js";

let mongo;
let token;

async function signUp() {
  const response = await request(app).post("/api/v1/auth/register").send({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  });
  token = response.body.token;
  return response;
}

function authorized() {
  return { Authorization: `Bearer ${token}` };
}

async function createResource() {
  const response = await request(app)
    .post("/api/v1/resources")
    .set(authorized())
    .send({
      name: "Test API",
      provider: "AWS",
      region: "us-east-1",
      type: "Compute",
      environment: "staging",
    });
  return response.body.data;
}

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
});

beforeEach(async () => {
  await Promise.all([
    Incident.deleteMany({}),
    Resource.deleteMany({}),
    User.deleteMany({}),
  ]);
  await signUp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("authentication", () => {
  it("registers and logs in without returning the password hash", async () => {
    const registered = await request(app).post("/api/v1/auth/register").send({
      name: "New User",
      email: "new@example.com",
      password: "password123",
    });
    expect(registered.status).toBe(201);
    expect(registered.body.user.passwordHash).toBeUndefined();

    const loggedIn = await request(app).post("/api/v1/auth/login").send({
      email: "new@example.com",
      password: "password123",
    });
    expect(loggedIn.status).toBe(200);
    expect(loggedIn.body.token).toBeTruthy();
  });

  it("rejects protected API access without a token", async () => {
    const response = await request(app).get("/api/v1/resources");
    expect(response.status).toBe(401);
  });

  it("rejects invalid registration input", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      name: "A",
      email: "not-an-email",
      password: "short",
    });
    expect(response.status).toBe(400);
  });
});

describe("resources", () => {
  it("supports create, read, update, and delete", async () => {
    const created = await createResource();
    expect(created.name).toBe("Test API");

    const read = await request(app)
      .get(`/api/v1/resources/${created._id}`)
      .set(authorized());
    expect(read.status).toBe(200);

    const updated = await request(app)
      .patch(`/api/v1/resources/${created._id}`)
      .set(authorized())
      .send({ status: "maintenance" });
    expect(updated.body.data.status).toBe("maintenance");

    const removed = await request(app)
      .delete(`/api/v1/resources/${created._id}`)
      .set(authorized());
    expect(removed.status).toBe(204);
  });

  it("filters and paginates resources", async () => {
    await createResource();
    await request(app).post("/api/v1/resources").set(authorized()).send({
      name: "Production Database",
      provider: "GCP",
      region: "us-central1",
      type: "Database",
      environment: "production",
    });

    const response = await request(app)
      .get("/api/v1/resources?q=database&environment=production&page=1&limit=1")
      .set(authorized());
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.pagination.total).toBe(1);
  });

  it("prevents deleting a resource with linked incidents", async () => {
    const resource = await createResource();
    await request(app).post("/api/v1/incidents").set(authorized()).send({
      title: "Test issue",
      description: "A test issue",
      resource: resource._id,
    });

    const response = await request(app)
      .delete(`/api/v1/resources/${resource._id}`)
      .set(authorized());
    expect(response.status).toBe(409);
  });
});

describe("incidents", () => {
  it("links incidents to a resource and requires resolution details", async () => {
    const resource = await createResource();
    const created = await request(app).post("/api/v1/incidents").set(authorized()).send({
      title: "Elevated latency",
      description: "API response times are high",
      severity: "high",
      resource: resource._id,
    });
    expect(created.status).toBe(201);
    expect(created.body.data.resource).toBe(resource._id);

    const invalidResolution = await request(app)
      .patch(`/api/v1/incidents/${created.body.data._id}`)
      .set(authorized())
      .send({ status: "resolved" });
    expect(invalidResolution.status).toBe(400);

    const resolved = await request(app)
      .patch(`/api/v1/incidents/${created.body.data._id}`)
      .set(authorized())
      .send({ status: "resolved", resolution: "Restarted the service" });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe("resolved");
    expect(resolved.body.data.resolvedAt).toBeTruthy();
  });
});
