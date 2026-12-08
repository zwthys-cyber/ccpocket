import { describe, expect, it } from "vitest";
import { authorizeHttp, galleryReadUrl } from "./http-auth.js";

describe("HTTP authorization", () => {
  const key = "test-only-key";
  const request = (url: string, method = "GET", authorization?: string) => ({ url, method, headers: { authorization } });
  it("rejects malformed request targets without throwing", () => {
    for (const path of ["http://[", "//[", "/\\["]) {
      expect(authorizeHttp(request(path), key)).toBe(false);
      expect(authorizeHttp(request(path))).toBe(false);
    }
  });
  it("rejects anonymous API listing, diagnostics, upload and deletion", () => {
    for (const [path, method] of [["/usage", "GET"], ["/doctor", "GET"], ["/api/gallery", "GET"], ["/api/gallery/upload", "POST"], ["/api/gallery/id", "DELETE"]]) {
      expect(authorizeHttp(request(path, method), key)).toBe(false);
      expect(authorizeHttp(request(path, method, `Bearer ${key}`), key)).toBe(true);
    }
  });
  it("binds gallery capabilities to one image and read method", () => {
    const url = galleryReadUrl("/api/gallery/id", key);
    expect(authorizeHttp(request(url), key)).toBe(true);
    expect(authorizeHttp(request(url.replace("/id?", "/other?")), key)).toBe(false);
    expect(authorizeHttp(request(url, "DELETE"), key)).toBe(false);
    expect(authorizeHttp(request(url), "rotated-key")).toBe(false);
    expect(authorizeHttp(request("/api/gallery/id"), key)).toBe(false);
  });
  it("preserves server-issued transfer capabilities without exposing listings", () => {
    expect(authorizeHttp(request(`/api/uploads/${"a".repeat(48)}`, "PUT"), key)).toBe(true);
    expect(authorizeHttp(request("/api/uploads"), key)).toBe(false);
    expect(authorizeHttp(request(`/api/media/${"a".repeat(48)}`), key)).toBe(true);
    expect(authorizeHttp(request("/images/aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"), key)).toBe(true);
    expect(authorizeHttp(request("/api/gallery", "GET", "Bearer invalid"), key)).toBe(false);
  });
});
