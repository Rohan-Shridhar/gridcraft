import assert from "node:assert/strict";
import { it } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { CreateAlbumSchema } from "../src/validators/albumValidator.js";
import { CreateArtworkInputSchema } from "../src/validators/artworkValidator.js";
import { CreateStoryInputSchema } from "../src/validators/storyValidator.js";

function assertValidationError(error, message) {
  const response = {};
  errorHandler(error, { method: "POST", path: "/test" }, {
    status(code) {
      response.status = code;
      return this;
    },
    json(body) {
      response.body = body;
    },
  }, assert.fail);
  assert.deepEqual(response, {
    status: 400,
    body: { error: { code: "VALIDATION_ERROR", message } },
  });
}

it("names the first missing or mistyped field without echoing the submitted value", () => {
  assertValidationError(CreateAlbumSchema.safeParse({}).error, "A string is required for name.");
  const input = { name: "Lamp", gridSize: "private input" };
  assertValidationError(CreateArtworkInputSchema.safeParse(input).error, "A number is required for gridSize.");
});

it("locates the affected Story frame and reports the duration limit", () => {
  const frame = { artworkId: "lamp", artworkPath: "lamp.json", durationMs: 150 };
  for (const [durationMs, limit] of [[19, "at least 20"], [10001, "at most 10000"]]) {
    const input = { name: "Glow", frames: [frame, { ...frame, durationMs }] };
    assertValidationError(CreateStoryInputSchema.safeParse(input).error, `frames[1].durationMs must be ${limit}.`);
  }
});

it("explains invalid pixel colors and types without exposing a regular expression", () => {
  for (const pixel of ["#xyz", false]) {
    const input = { name: "Lamp", gridSize: 16, cells: [pixel, ...Array(255).fill(null)] };
    assertValidationError(CreateArtworkInputSchema.safeParse(input).error, "cells[0] must be a hex color or null.");
  }
});

it("preserves messages supplied by the validators", () => {
  assertValidationError(CreateAlbumSchema.safeParse({ name: "" }).error, "Album name is required");
  const input = { name: "Lamp", gridSize: 16, cells: Array(255).fill(null) };
  assertValidationError(
    CreateArtworkInputSchema.safeParse(input).error,
    "cells array length (255) must match gridSize * gridSize (256)"
  );
});

it("uses a safe fallback if a validation error has no usable issues", () => {
  assertValidationError({ name: "ZodError", issues: [], message: "internal error" }, "Invalid request data.");
});

it("rejects malformed JSON without echoing a raw parser error", async () => {
  const res = await request(createApp())
    .post("/api/v1/albums")
    .set("Content-Type", "application/json")
    .send('{"name": invalid}');
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, {
    error: { code: "REQUEST_FAILED", message: "Request body must be valid JSON." },
  });
});
