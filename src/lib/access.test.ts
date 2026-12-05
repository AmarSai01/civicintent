import { describe, expect, it } from "vitest";
import { accessTo } from "./access";

describe("who may open which page", () => {
  it("lets visitors see only the public pages", () => {
    for (const p of ["/", "/about", "/help", "/accessibility", "/how-it-works", "/login"]) expect(accessTo(p, null)).toBe("open");
    for (const p of ["/bills", "/officer", "/payments", "/applications/KR-1", "/apply/income-certificate", "/activity"]) expect(accessTo(p, null)).toBe("login");
  });

  it("keeps citizens to citizen pages", () => {
    for (const p of ["/services", "/apply/x", "/bills", "/payments", "/reports", "/schemes/compare", "/documents", "/activity"]) expect(accessTo(p, "citizen")).toBe("open");
    expect(accessTo("/officer", "citizen")).toBe("not-yours");
  });

  it("keeps officers to the review work", () => {
    for (const p of ["/officer", "/applications/KR-1", "/complaints", "/activity", "/how-it-works"]) expect(accessTo(p, "officer")).toBe("open");
    for (const p of ["/services", "/bills", "/payments", "/schemes", "/documents", "/apply/x"]) expect(accessTo(p, "officer")).toBe("not-yours");
  });

  it("gives admins the overview pages but not the citizen ones", () => {
    for (const p of ["/officer", "/payments", "/complaints", "/services", "/activity"]) expect(accessTo(p, "admin")).toBe("open");
    for (const p of ["/bills", "/apply/x", "/documents", "/schemes", "/reports"]) expect(accessTo(p, "admin")).toBe("not-yours");
  });

  it("leaves unknown addresses to the not-found page", () => {
    expect(accessTo("/no-such-page", null)).toBe("open");
    expect(accessTo("/billsx", "officer")).toBe("open");
  });
});
