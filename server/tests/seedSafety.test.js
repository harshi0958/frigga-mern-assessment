import { describe, expect, it } from "vitest";
import { assertLocalMongoUri } from "../src/scripts/localMongoUri.js";

describe("assertLocalMongoUri", () => {
  it.each([
    ["localhost", "mongodb://localhost:27017/frigga_assessment"],
    ["IPv4 loopback", "mongodb://127.0.0.1:27017/frigga_assessment"],
  ])("allows %s", (_label, uri) => {
    expect(() => assertLocalMongoUri(uri)).not.toThrow();
  });

  it.each([
    ["remote host", "mongodb://db.example.com:27017/frigga_assessment"],
    ["MongoDB Atlas SRV", "mongodb+srv://cluster.example.com/frigga_assessment"],
    ["multiple hosts", "mongodb://localhost:27017,db.example.com:27017/db"],
    ["non-loopback IP", "mongodb://127.0.0.2:27017/frigga_assessment"],
    ["malformed URI", "not-a-mongodb-uri"],
    ["missing URI", undefined],
  ])("rejects %s without echoing the supplied URI", (_label, uri) => {
    let message = "";
    try {
      assertLocalMongoUri(uri);
    } catch (error) {
      message = error.message;
    }

    expect(message).toMatch(/MONGO_URI.*localhost.*127\.0\.0\.1/);
    if (typeof uri === "string") {
      expect(message).not.toContain(uri);
    }
  });
});
