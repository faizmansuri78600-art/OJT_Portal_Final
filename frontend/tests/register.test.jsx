// Registration wizard (student + company): steps, validation and the exact payload sent to POST /auth/register.
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { vi, describe, test, expect, beforeEach, afterEach } from "vitest";

vi.mock("../src/services/api.js", async (orig) => {
  const real = await orig();
  return { ...real, default: { post: vi.fn(() => Promise.resolve({ data: { data: {} } })), get: vi.fn(() => Promise.resolve({ data: { data: {} } })), put: vi.fn(), patch: vi.fn(), defaults: { baseURL: "http://x/api" } } };
});
import api from "../src/services/api.js";
import Register, { validateStep, validateCompanyStep, normalizeWebsite } from "../src/pages/auth/Register.jsx";

const wrap = (path = "/register") => render(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="*" element={<Register />} /></Routes></MemoryRouter>
);
const type = (label, value) => fireEvent.change(screen.getByLabelText(new RegExp(label, "i")), { target: { value } });
const next = () => fireEvent.click(screen.getByRole("button", { name: /next/i }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

describe("student wizard", () => {
  test("4 steps, then posts JSON and shows the check-email screen", async () => {
    wrap();
    type("Full name", "Zoya Khan"); type("^Email", "zoya@aisc.edu"); type("Mobile number", "9876543210"); type("Date of birth", "2004-05-10");
    fireEvent.click(screen.getByLabelText("Female")); type("^Address", "Camp, Pune");
    next();
    type("Roll number", "BCA-101"); type("Department", "BCA"); type("^Year", "Second Year");
    next();
    type("^Password", "Abcdef12"); type("Confirm password", "Abcdef12");
    next();
    expect(screen.getByText(/step 4 of 4/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^register$/i }));
    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeTruthy());
    expect(api.post).toHaveBeenCalledWith("/auth/register", {
      role: "Student", name: "Zoya Khan", email: "zoya@aisc.edu", password: "Abcdef12", rollNumber: "BCA-101", department: "BCA",
      phone: "9876543210", dateOfBirth: "2004-05-10", gender: "Female", address: "Camp, Pune", year: "Second Year",
    });
  });

  test("Next stays on step 1 and shows errors when required fields are empty", () => {
    wrap();
    next();
    expect(screen.getByText(/enter your full name/i)).toBeTruthy();
    expect(screen.getByText(/step 1 of 4/i)).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("company wizard", () => {
  test("4 steps, then posts FormData with every company field", async () => {
    wrap("/register?role=company");
    expect(screen.getAllByText("Company Registration").length).toBeGreaterThan(0);
    type("Company / Organization Name", "Acme Technologies"); type("^Company Type", "Startup"); type("^Industry", "IT / Software");
    type("Company Website", "www.acme.com"); type("^Company Size", "11-50 employees");
    type("About the Company", "Acme builds software for schools and colleges across Maharashtra and India.");
    next();
    expect(screen.getByText(/step 2 of 4/i)).toBeTruthy();
    type("Contact Person Name", "Sam Patil"); type("^Official Email", "hr@acme.com"); type("Mobile Number", "9876543210");
    type("^City", "Pune"); type("^State", "Maharashtra");
    fireEvent.change(document.querySelector("#proof"), { target: { files: [new File(["%PDF"], "proof.pdf", { type: "application/pdf" })] } });
    next();
    type("^Password", "Abcdef12"); type("Confirm password", "Abcdef12");
    next();
    expect(screen.getByText(/step 4 of 4/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^register$/i }));
    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeTruthy());
    const [url, fd] = api.post.mock.calls[0];
    expect(url).toBe("/auth/register");
    expect(fd instanceof FormData).toBe(true);
    const got = Object.fromEntries(fd.entries());
    expect(got).toMatchObject({
      role: "CompanyCoordinator", name: "Sam Patil", email: "hr@acme.com", password: "Abcdef12", companyName: "Acme Technologies",
      companyType: "Startup", industry: "IT / Software", companySize: "11-50 employees", phone: "9876543210",
      city: "Pune", state: "Maharashtra", website: "https://www.acme.com",
    });
    expect(got.description.length).toBeGreaterThanOrEqual(50);
    expect("designation" in got).toBe(false); // empty optional fields are never sent
  });

  test("About the Company shorter than 50 characters blocks Next", () => {
    wrap("/register?role=company");
    type("About the Company", "Too short");
    next();
    expect(screen.getByText(/at least 50 characters/i)).toBeTruthy();
    expect(screen.getByText(/step 1 of 4/i)).toBeTruthy();
  });
});

describe("validators", () => {
  test("student step 1 and company step 1 report missing fields", () => {
    expect(Object.keys(validateStep(0, { name: "", email: "x", phone: "1", dateOfBirth: "", gender: "", address: "" }))).toEqual(["name", "email", "phone", "dateOfBirth", "gender", "address"]);
    expect(Object.keys(validateCompanyStep(0, { companyName: "", companyType: "", industry: "", companySize: "", website: "", registrationNumber: "", description: "" }))).toEqual(["companyName", "companyType", "industry", "companySize", "description"]);
  });
  test("website gets https:// when missing", () => {
    expect(normalizeWebsite("www.acme.com")).toBe("https://www.acme.com");
    expect(normalizeWebsite("http://acme.com")).toBe("http://acme.com");
    expect(normalizeWebsite("  ")).toBe("");
  });
});
