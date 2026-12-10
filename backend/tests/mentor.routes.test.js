const request = require("supertest");
const app = require("../src/app");

// No token must return 401 on every mentor and announcement route (Definition of Done, item 5).
const routes = [
  ["get", "/api/mentor/dashboard"],
  ["get", "/api/mentor/students"],
  ["get", "/api/mentor/students/AJ001"],
  ["get", "/api/mentor/diary"],
  ["patch", "/api/mentor/diary/WR001/review"],
  ["get", "/api/mentor/reports"],
  ["patch", "/api/mentor/reports/FR001/review"],
  ["get", "/api/mentor/evaluations/AJ001"],
  ["put", "/api/mentor/evaluations/AJ001"],
  ["post", "/api/mentor/evaluations/AJ001/submit"],
  ["get", "/api/announcements"],
  ["post", "/api/announcements"],
  ["put", "/api/announcements/AN001"],
  ["delete", "/api/announcements/AN001"],
];

describe("mentor and announcement routes without a token", () => {
  it.each(routes)("%s %s returns 401", async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
  });
});
