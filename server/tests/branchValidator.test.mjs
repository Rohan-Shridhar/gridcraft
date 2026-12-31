import assert from "node:assert/strict";
import { it } from "node:test";
import { assertSafeBranchName } from "../src/validators/branchValidator.js";

it("accepts valid branch names", () => {
  for (const name of ["main", "feat/pixel-brush", "release-1.0.2", "user/alice/fix_bug"]) {
    assert.equal(assertSafeBranchName(name), name);
  }
});

it("rejects invalid characters, slashes, dots, and lock suffixes", () => {
  for (const name of [
    "",
    null,
    "-leading-dash",
    "/leading-slash",
    "trailing-slash/",
    "double//slash",
    "bad..dots",
    "bad\\backslash",
    "has space",
    "branch.lock",
    "trailing-dot.",
  ]) {
    assert.throws(() => assertSafeBranchName(name), { code: "VALIDATION_ERROR", status: 400 });
  }
});

it("rejects reserved name HEAD", () => {
  assert.throws(() => assertSafeBranchName("HEAD"), { code: "VALIDATION_ERROR", status: 400 });
});

it("rejects branch names exceeding 255 characters", () => {
  assert.equal(assertSafeBranchName("a".repeat(255)).length, 255);
  assert.throws(() => assertSafeBranchName("a".repeat(256)), { code: "VALIDATION_ERROR", status: 400 });
});
