import assert from "node:assert/strict";
import { it } from "node:test";
import { ArtworkSchema, CreateArtworkInputSchema } from "../src/validators/artworkValidator.js";

const createInput = { name: "Lantern", gridSize: 16 };
const artwork = {
  format: "gridcraft-artwork",
  schemaVersion: 1,
  id: "lantern",
  ...createInput,
  width: 16,
  height: 16,
  backgroundColor: "transparent",
  cells: ["#aBc", "#FF880080", ...Array(254).fill(null)],
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

function firstIssue(schema, input, context) {
  const result = schema.safeParse(input);
  assert.equal(result.success, false, context);
  return result.error.issues[0];
}

it("accepts short hex, alpha and empty pixels and defaults the optional description", () => {
  assert.deepEqual(ArtworkSchema.parse(artwork), { ...artwork, description: "" });
});

it("rejects each missing required artwork property independently", () => {
  for (const key of Object.keys(artwork)) {
    const incomplete = { ...artwork };
    delete incomplete[key];
    assert.deepEqual(firstIssue(ArtworkSchema, incomplete, `missing ${key}`).path, [key]);
  }
});

it("rejects an unsupported grid size even when dimensions and pixel count agree", () => {
  const square = {
    ...artwork, gridSize: 24, width: 24, height: 24, cells: Array(24 * 24).fill(null),
  };
  assert.deepEqual(firstIssue(ArtworkSchema, square).path, ["gridSize"]);
});

it("requires both dimensions to match the declared grid size", () => {
  for (const dimensions of [{ width: 32 }, { height: 32 }, { width: 32, height: 32 }]) {
    const result = ArtworkSchema.safeParse({ ...artwork, ...dimensions });
    assert.equal(result.success, false, JSON.stringify(dimensions));
  }
});

it("identifies the malformed pixel in an otherwise complete grid", () => {
  for (const pixel of ["transparent", "#12g", "#12345", 0, ["#fff"]]) {
    const cells = [...artwork.cells];
    cells[255] = pixel;
    const issue = firstIssue(ArtworkSchema, { ...artwork, cells }, JSON.stringify(pixel));
    assert.deepEqual(issue.path, ["cells", 255]);
  }
});

it("allows a blank canvas to be created without supplying cells", () => {
  assert.deepEqual(CreateArtworkInputSchema.parse(createInput), {
    ...createInput,
    description: "",
    backgroundColor: "transparent",
  });
});

for (const [kind, schema, input] of [
  ["creation input", CreateArtworkInputSchema, createInput],
  ["saved artwork", ArtworkSchema, artwork],
]) {
  it(`reports the actual and expected cell counts for ${kind}`, () => {
    for (const length of [255, 257]) {
      const issue = firstIssue(schema, { ...input, cells: Array(length).fill(null) });
      assert.deepEqual(issue.path, ["cells"]);
      assert.match(issue.message, new RegExp(`cells.*${length}.*256`));
    }
  });
}
