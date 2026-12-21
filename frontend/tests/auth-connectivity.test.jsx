// Proves the three places where the frontend used to disagree with the backend, and that the auth pages render and call the services.
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { vi, describe, test, expect, beforeEach } from "vitest";

vi.mock("../src/services/api.js", async (orig) => {
  const real = await orig();
  return { ...real, default: { post: vi.fn(() => Promise.resolve({ data: { data: {} } })), get: vi.fn(() => Promise.resolve({ data: { data: {} } })), put: vi.fn(), patch: vi.fn(), defaults: { baseURL: "http://x/api" } } };
});
import api from "../src/services/api.js";
import * as authService from "../src/services/authService.js";
import * as activity from "../src/services/studentActivityService.js";
import { ToastProvider } from "../src/components/common/Toast.jsx";
import { AuthProvider } from "../src/context/AuthContext.jsx";
import Register from "../src/pages/auth/Register.jsx";
import Login from "../src/pages/auth/Login.jsx";

const wrap = (ui, path = "/") => render(
  <MemoryRouter initialEntries={[path]}><ToastProvider><AuthProvider><Routes><Route path="*" element={ui} /></Routes></AuthProvider></ToastProvider></MemoryRouter>
);

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });

describe("service bodies match the backend validators", () => {
  test("reset-password sends newPassword", async () => {
    await authService.resetPassword({ token: "a".repeat(64), password: "Abcdef12" });
    expect(api.post).toHaveBeenCalledWith("/auth/reset-password", { token: "a".repeat(64), newPassword: "Abcdef12" });
  });
  test("register renames file to proof", async () => {
    const fd = new FormData();
    fd.append("role", "CompanyCoordinator");
    fd.append("file", new Blob(["x"]), "proof.pdf");
    await authService.register(fd);
    const sent = api.post.mock.calls[0][1];
    expect(sent.has("proof")).toBe(true);
    expect(sent.has("file")).toBe(false);
  });
  test("attendance never sends date", async () => {
    await activity.markAttendance({ date: "2026-12-15", status: "Present", hoursLogged: 6, taskNote: "x" });
    expect(api.post).toHaveBeenCalledWith("/attendance", { status: "Present", hoursLogged: 6, taskNote: "x" });
  });
});

describe("auth pages", () => {
  test("Login shows validation text without calling the API", () => {
    wrap(<Login />);
    fireEvent.click(screen.getByRole("button", { name: /^login$/i }));
    expect(screen.getByText(/enter your email and password/i)).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });
  test("Student register walks the 4 steps, posts JSON and shows the check-email screen", async () => {
    wrap(<Register />);
    const type = (label, value) => fireEvent.change(screen.getByLabelText(new RegExp(label, "i")), { target: { value } });
    const next = () => fireEvent.click(screen.getByRole("button", { name: /next/i }));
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
    wrap(<Register />);
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText(/enter your full name/i)).toBeTruthy();
    expect(screen.getByText(/step 1 of 4/i)).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });
  test("Company registration still posts FormData", async () => {
    wrap(<Register />, "/register?role=company");
    const type = (label, value) => fireEvent.change(screen.getByLabelText(new RegExp(label, "i")), { target: { value } });
    type("Your name", "Sam"); type("^Email", "sam@acme.com"); type("^Company name", "Acme"); type("^Password", "Abcdef12"); type("Confirm password", "Abcdef12");
    fireEvent.click(screen.getByRole("button", { name: /^register$/i }));
    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeTruthy());
    const fd = api.post.mock.calls[0][1];
    expect(fd instanceof FormData).toBe(true);
    expect(fd.get("companyName")).toBe("Acme");
  });
});
