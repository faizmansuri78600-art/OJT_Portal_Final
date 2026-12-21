// About Us page: text comes from GET /public/pages/about (services mocked, no backend needed).
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, test, expect, afterEach } from "vitest";

vi.mock("../src/services/publicService.js", () => ({ getPage: vi.fn() }));
import * as pub from "../src/services/publicService.js";
import About from "../src/pages/public/About.jsx";

const wrap = () => render(<MemoryRouter><About /></MemoryRouter>);
afterEach(() => cleanup());

describe("About Us page", () => {
  test("shows the API text for department, intro and vision", async () => {
    pub.getPage.mockResolvedValue({ sections: [
      { key: "intro", title: "About the OJT programme", body: "120 hours under a mentor.", imageUrl: null },
      { key: "vision", title: "Our vision", body: "Job-ready graduates.", imageUrl: null },
      { key: "department", title: "Department of BCA Science", body: "Manages OJT through this portal.", imageUrl: null },
    ] });
    wrap();
    expect(await screen.findByText("Department of BCA Science")).toBeTruthy();
    expect(pub.getPage).toHaveBeenCalledWith("about");
    expect(screen.getByText("About the OJT programme")).toBeTruthy();
    expect(screen.getByText("Job-ready graduates.")).toBeTruthy();
    expect(screen.getByText("Our Core Values")).toBeTruthy();
  });

  test("a script tag in stored text is shown as text only", async () => {
    pub.getPage.mockResolvedValue({ sections: [{ key: "department", title: "D", body: "<script>alert(1)</script>", imageUrl: null }] });
    const { container } = wrap();
    await waitFor(() => expect(container.textContent).toContain("<script>alert(1)</script>"));
    expect(container.querySelector("script")).toBeNull();
  });

  test("API failure shows an error with Retry, not an endless spinner (S65)", async () => {
    pub.getPage.mockRejectedValue(Object.assign(new Error("Network Error"), { response: undefined }));
    wrap();
    expect(await screen.findByText(/Cannot reach the server/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /retry/i })).toBeTruthy();
  });
});
