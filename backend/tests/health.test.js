const request = require("supertest");
const app = require("../src/app");

describe("health", () => {
  it("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("protected route without token returns 401", async () => {
    const res = await request(app).get("/api/students/me");
    expect(res.status).toBe(401);
  });

  it("unknown route returns 404", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
  });
});
