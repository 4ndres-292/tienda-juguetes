import { describe, expect, it } from "vitest";
import {
  assertAllowedAdmin,
  getAdminRouteDestination,
  isAllowedAdmin,
} from "@/features/admin/utils/adminAuthorization";

describe("isAllowedAdmin", () => {
  it("allows only the configured user", () => {
    expect(isAllowedAdmin("admin-id", "admin-id")).toBe(true);
    expect(isAllowedAdmin("other-id", "admin-id")).toBe(false);
    expect(isAllowedAdmin(undefined, "admin-id")).toBe(false);
  });

  it("blocks administrative operations without authorization", () => {
    expect(() => assertAllowedAdmin(undefined, "admin-id")).toThrow(
      "Administrator authorization required",
    );
    expect(() => assertAllowedAdmin("other-id", "admin-id")).toThrow();
  });
});

describe("getAdminRouteDestination", () => {
  it("redirects unauthenticated visitors from administration to login", () => {
    expect(getAdminRouteDestination(false, false)).toBe("/admin/login");
  });

  it("redirects an authenticated administrator from login to the panel", () => {
    expect(getAdminRouteDestination(true, true)).toBe("/admin");
  });

  it("keeps valid login and administration destinations", () => {
    expect(getAdminRouteDestination(false, true)).toBeNull();
    expect(getAdminRouteDestination(true, false)).toBeNull();
  });
});
