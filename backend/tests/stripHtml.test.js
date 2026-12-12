// Pure unit test, no database needed.
const stripHtml = require("../src/utils/stripHtml");

describe("stripHtml (W5, R22, S56)", () => {
  test("removes script elements with their content", () => {
    expect(stripHtml("<script>alert(1)</script>")).toBe("");
    expect(stripHtml("Great <script>alert(1)</script> experience")).toBe("Great experience");
  });
  test("removes tags and broken tags (onerror payloads)", () => {
    expect(stripHtml("<b>Ravi</b>   Patil")).toBe("Ravi Patil");
    expect(stripHtml("<img src=x onerror=alert(1)>")).toBe("");
    expect(stripHtml("<img src=x onerror=alert(1)")).toBe("");
    expect(stripHtml("<<script>script>alert(1)<</script>/script>")).toBe("");
  });
  test("keeps normal text, comparison signs and handles null", () => {
    expect(stripHtml("a < b and c > d")).toBe("a < b and c > d");
    expect(stripHtml(null)).toBe("");
    expect(stripHtml("Zoya\u0000 Ansari")).toBe("Zoya Ansari");
  });
});
