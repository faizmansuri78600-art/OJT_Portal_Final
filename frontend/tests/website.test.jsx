// Frontend smoke tests for the website module (no backend needed: services are mocked).
// Covers S50, S51, S56, S58 to S61, S63 (UI side), S65, S67, TC-U06 (menu links open real pages), WM1.
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, test, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

vi.mock("../src/services/publicService.js", () => ({
  getSite: vi.fn(), getPage: vi.fn(), listPublicNews: vi.fn(), getPublicNews: vi.fn(), listPublicFaqs: vi.fn(),
  listPublicStories: vi.fn(), listPublicPartners: vi.fn(), sendContactMessage: vi.fn(),
}));
vi.mock("../src/services/websiteService.js", () => {
  const never = () => new Promise(() => {});
  return {
    getWebsiteDashboard: vi.fn(never), getSiteSettings: vi.fn(never), updateSiteSettings: vi.fn(), listPages: vi.fn(never),
    savePageDraft: vi.fn(), publishPage: vi.fn(), rollbackPage: vi.fn(), listMedia: vi.fn(never), uploadMedia: vi.fn(), deleteMedia: vi.fn(),
    listMessages: vi.fn(never), openMessage: vi.fn(), updateMessage: vi.fn(),
  };
});

import * as pub from "../src/services/publicService.js";
import * as web from "../src/services/websiteService.js";
import PlainTextView from "../src/components/common/PlainTextView.jsx";
import Home from "../src/pages/public/Home.jsx";
import Contact, { validateContact } from "../src/pages/public/Contact.jsx";
import NewsDetail from "../src/pages/public/NewsDetail.jsx";
import Faq from "../src/pages/public/Faq.jsx";
import PageContent from "../src/pages/admin/website/PageContent.jsx";
import ContactMessages from "../src/pages/admin/website/ContactMessages.jsx";
import { checkFile } from "../src/pages/admin/website/MediaLibrary.jsx";
import AppRoutes from "../src/routes/AppRoutes.jsx";
import { AuthProvider } from "../src/context/AuthContext.jsx";
import { ThemeProvider } from "../src/context/ThemeContext.jsx";
import { ToastProvider } from "../src/components/common/Toast.jsx";
import { ADMIN_WEBSITE_MENU, PUBLIC_MENU, ADMIN_MENU } from "../src/routes/paths.js";

const wrap = (ui, route = "/") => render(<MemoryRouter initialEntries={[route]}><ThemeProvider><ToastProvider>{ui}</ToastProvider></ThemeProvider></MemoryRouter>);
const netErr = () => Object.assign(new Error("Network Error"), { response: undefined });
const httpErr = (status, message, code) => Object.assign(new Error("x"), { response: { status, data: { message, code } } });

beforeEach(() => {
  pub.getSite.mockResolvedValue({ collegeName: "AISC", tagline: "", logoUrl: null, address: "", phone: "", email: "", mapUrl: "", socialLinks: {}, footerText: "" });
  pub.listPublicNews.mockResolvedValue({ items: [], page: 1, pages: 0, total: 0, limit: 3 });
  pub.listPublicPartners.mockResolvedValue([]);
});
afterEach(() => { cleanup(); localStorage.clear(); });

describe("plain text only (WM1, S56)", () => {
  test("a script tag in stored text is shown as text and never becomes an element", () => {
    const { container } = render(<PlainTextView text={'Hello <script>alert(1)</script>\n\nSecond <img src=x onerror=alert(1)> paragraph'} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(container.textContent).toContain("<script>alert(1)</script>");
  });
  test("the project never uses dangerouslySetInnerHTML", () => {
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
    const bad = walk("src").filter((f) => /\.(jsx?|tsx?)$/.test(f)).filter((f) => fs.readFileSync(f, "utf8").includes("dangerouslySetInnerHTML"));
    expect(bad).toEqual([]);
  });
});

describe("public pages", () => {
  test("Home shows the API text (S50)", async () => {
    pub.getPage.mockResolvedValue({ pageKey: "home", sections: [{ key: "hero", title: "OJT made simple", body: "Register and apply.", imageUrl: null }] });
    wrap(<Home />);
    expect(await screen.findByRole("heading", { level: 1, name: "OJT made simple" })).toBeTruthy();
    expect(screen.getByText("Register and apply.")).toBeTruthy();
  });

  test("backend down: friendly error with Retry, then recovers (S65)", async () => {
    pub.getPage.mockRejectedValueOnce(netErr()).mockResolvedValue({ pageKey: "home", sections: [{ key: "hero", title: "Back again", body: "", imageUrl: null }] });
    wrap(<Home />);
    expect(await screen.findByText(/Cannot reach the server/)).toBeTruthy();
    expect(screen.queryByText("Loading...")).toBeNull();
    fireEvent.click(screen.getByText("Retry"));
    expect(await screen.findByRole("heading", { level: 1, name: "Back again" })).toBeTruthy();
  });

  test("news detail 404 shows a friendly message (S62)", async () => {
    pub.getPublicNews.mockRejectedValue(httpErr(404, "News item not found", "NEWS_NOT_FOUND"));
    render(
      <MemoryRouter initialEntries={["/news/NW006"]}>
        <ThemeProvider><ToastProvider><AuthProvider><AppRoutes /></AuthProvider></ToastProvider></ThemeProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText(/not available/)).toBeTruthy();
  });

  test("FAQ groups questions by category", async () => {
    pub.listPublicFaqs.mockResolvedValue([
      { _id: "FQ005", question: "How does my company get approved?", answer: "Register.", category: "Company", displayOrder: 5 },
      { _id: "FQ001", question: "What is OJT?", answer: "Training.", category: "General", displayOrder: 1 },
    ]);
    wrap(<Faq />);
    expect(await screen.findByText("What is OJT?")).toBeTruthy();
    expect(screen.getByText("How does my company get approved?")).toBeTruthy();
  });
});

describe("contact form (S58 to S60)", () => {
  test("validateContact follows R24", () => {
    expect(validateContact({ name: "A", email: "bad", phone: "12", subject: "Hi", message: "short" })).toMatchObject({ name: expect.any(String), email: expect.any(String), phone: expect.any(String), subject: expect.any(String), message: expect.any(String) });
    expect(validateContact({ name: "Mr K", email: "k@example.com", phone: "", subject: "Hello", message: "A real message here" })).toEqual({});
  });

  const fill = (v) => {
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: v.name } });
    fireEvent.change(screen.getByLabelText(/Email Address/), { target: { value: v.email } });
    fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: v.subject } });
    fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: v.message } });
  };

  test("invalid form shows field errors and sends nothing", async () => {
    pub.getPage.mockResolvedValue({ pageKey: "contact", sections: [] });
    wrap(<Contact />);
    fireEvent.click(await screen.findByText("Send Message"));
    expect(await screen.findByText(/enter a valid email/i)).toBeTruthy();
    expect(pub.sendContactMessage).not.toHaveBeenCalled();
  });

  test("valid form is sent with an empty honeypot and shows the thank-you message", async () => {
    pub.getPage.mockResolvedValue({ pageKey: "contact", sections: [] });
    pub.sendContactMessage.mockResolvedValue(null);
    wrap(<Contact />);
    await screen.findByText("Send Message");
    fill({ name: "Mr Kulkarni", email: "k@example.com", subject: "OJT dates", message: "When do registrations begin?" });
    fireEvent.click(screen.getByText("Send Message"));
    expect(await screen.findByText(/Thank you/)).toBeTruthy();
    expect(pub.sendContactMessage).toHaveBeenCalledWith(expect.objectContaining({ website: "", email: "k@example.com" }));
  });

  test("server 429 is shown to the visitor", async () => {
    pub.getPage.mockResolvedValue({ pageKey: "contact", sections: [] });
    pub.sendContactMessage.mockRejectedValue(httpErr(429, "Too many requests. Please try again later.", "TOO_MANY_REQUESTS"));
    wrap(<Contact />);
    await screen.findByText("Send Message");
    fill({ name: "Mr Kulkarni", email: "k@example.com", subject: "OJT dates", message: "When do registrations begin?" });
    fireEvent.click(screen.getByText("Send Message"));
    expect(await screen.findByText(/Too many requests/)).toBeTruthy();
  });
});

describe("admin Page Content (S51 to S53, S67)", () => {
  const page = (over = {}) => ({
    _id: "PC001", pageKey: "home", version: 2,
    published: { sections: [{ key: "hero", title: "Live title", body: "Live", imageMediaId: null }], publishedOn: "2026-12-01T10:00:00Z" },
    draft: null, previous: null, ...over,
  });
  const others = [page({ _id: "PC002", pageKey: "about", version: 3 }), page({ _id: "PC003", pageKey: "contact", version: 1 })];

  beforeEach(() => { web.listMedia.mockResolvedValue([]); });

  test("Save draft sends the version the admin saw; Publish stays disabled until the draft is saved", async () => {
    web.listPages.mockResolvedValue([page(), ...others]);
    web.savePageDraft.mockResolvedValue(page({ version: 3, draft: { sections: [{ key: "hero", title: "New title", body: "Live", imageMediaId: null }], updatedOn: "2026-12-05T11:00:00Z" } }));
    wrap(<PageContent />);
    const title = await screen.findByDisplayValue("Live title");
    expect(screen.getByText("Publish").disabled).toBe(true);
    fireEvent.change(title, { target: { value: "New title" } });
    fireEvent.click(screen.getByText("Save draft"));
    expect(await screen.findByText(/Draft saved/)).toBeTruthy();
    expect(web.savePageDraft).toHaveBeenCalledWith("home", { version: 2, sections: expect.arrayContaining([expect.objectContaining({ key: "hero", title: "New title" })]) });
    expect(screen.getByText("Draft pending")).toBeTruthy();
    expect(screen.getByText("Publish").disabled).toBe(false);
  });

  test("stale version (409) shows 'Content changed' and blocks further saving (S67)", async () => {
    web.listPages.mockResolvedValue([page(), ...others]);
    web.savePageDraft.mockRejectedValue(httpErr(409, "Content changed, reload", "VERSION_CONFLICT"));
    wrap(<PageContent />);
    fireEvent.change(await screen.findByDisplayValue("Live title"), { target: { value: "Mine" } });
    fireEvent.click(screen.getByText("Save draft"));
    expect((await screen.findAllByText(/Content changed, reload/)).length).toBeGreaterThan(0);
    expect(screen.getByText("Save draft").disabled).toBe(true);
    expect(screen.getByText("Reload the page content")).toBeTruthy();
  });

  test("Rollback is available only when a previous version exists, and asks for confirmation", async () => {
    web.listPages.mockResolvedValue([page({ previous: { sections: [], publishedOn: "2026-12-01T10:05:00Z" } }), ...others]);
    web.rollbackPage.mockResolvedValue(page({ version: 3 }));
    wrap(<PageContent />);
    await screen.findByDisplayValue("Live title");
    fireEvent.click(screen.getByText("Rollback"));
    expect(await screen.findByText("Roll back this page?")).toBeTruthy();
    expect(web.rollbackPage).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByText("Rollback").pop());
    await waitFor(() => expect(web.rollbackPage).toHaveBeenCalledWith("home", 2));
  });
});

describe("admin Contact Messages (S61)", () => {
  const row = (over) => ({ _id: "CM001", name: "Mr. Kulkarni", email: "k@example.com", phone: null, subject: "OJT dates", message: "When?", status: "New", internalNote: null, createdAt: "2026-12-07T10:00:00Z", ...over });

  test("opening a message marks it Read; Replied and Close are offered, never 'New'", async () => {
    web.listMessages.mockResolvedValue({ items: [row()], page: 1, pages: 1, total: 1, limit: 15 });
    web.openMessage.mockResolvedValue(row({ status: "Read", handledOn: "2026-12-12T10:00:00Z", handledByUserId: "U001" }));
    web.updateMessage.mockResolvedValue(row({ status: "Replied" }));
    wrap(<ContactMessages />);
    fireEvent.click(await screen.findByText("Mr. Kulkarni"));
    expect(await screen.findByText("Mark Replied")).toBeTruthy();
    expect(web.openMessage).toHaveBeenCalledWith("CM001");
    expect(screen.queryByText(/Mark New/i)).toBeNull();
    fireEvent.click(screen.getByText("Mark Replied"));
    await waitFor(() => expect(web.updateMessage).toHaveBeenCalledWith("CM001", expect.objectContaining({ status: "Replied" })));
    await waitFor(() => expect(screen.queryByText("Mark Replied")).toBeNull());
    expect(screen.getByText("Close message")).toBeTruthy();
  });
});

describe("media library client checks (S57)", () => {
  const f = (name, size) => ({ name, size });
  test("accepts jpg/png/webp up to 2 MB, rejects the rest", () => {
    expect(checkFile(f("a.png", 1000))).toBe("");
    expect(checkFile(f("a.WEBP", 1000))).toBe("");
    expect(checkFile(f("virus.exe", 1000))).not.toBe("");
    expect(checkFile(f("logo.svg", 1000))).not.toBe("");
    expect(checkFile(f("big.png", 3 * 1024 * 1024))).not.toBe("");
    expect(checkFile(null)).not.toBe("");
  });
});

describe("menus open real pages (TC-U06, M10)", () => {
  const asAdmin = () => {
    localStorage.setItem("token", "t");
    localStorage.setItem("user", JSON.stringify({ id: "U001", name: "Admin", role: "Administrator", mustChangePassword: false }));
  };

  test.each([...ADMIN_WEBSITE_MENU, ...ADMIN_MENU].map((m) => [m.label, m.path]))("admin menu '%s' -> %s is a real route", (label, p) => {
    asAdmin();
    render(
      <MemoryRouter initialEntries={[p]}>
        <ThemeProvider><ToastProvider><AuthProvider><AppRoutes /></AuthProvider></ToastProvider></ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.queryByText("NotFound")).toBeNull();
    expect(screen.getAllByText("Website Dashboard").length).toBeGreaterThan(0); // sidebar rendered => AdminLayout matched
  });

  test.each(PUBLIC_MENU.map((m) => [m.label, m.path]))("public menu '%s' -> %s is a real route", async (label, p) => {
    pub.getPage.mockResolvedValue({ pageKey: "x", sections: [] });
    pub.listPublicFaqs.mockResolvedValue([]);
    pub.listPublicStories.mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={[p]}>
        <ThemeProvider><ToastProvider><AuthProvider><AppRoutes /></AuthProvider></ToastProvider></ThemeProvider>
      </MemoryRouter>
    );
    expect((await screen.findAllByText("AISC")).length).toBeGreaterThan(0); // site name from settings in the navbar
    expect(screen.queryByText("NotFound")).toBeNull();
  });
});
