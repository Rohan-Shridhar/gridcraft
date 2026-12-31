import { z } from "zod";

const defaultMessage = z.locales.en().localeError;
const valueTypes = {
  string: "A string",
  number: "A number",
  int: "An integer",
  boolean: "A boolean",
  array: "An array",
  object: "An object",
};

export function validationMessage(error) {
  const issue = error.issues?.[0];
  if (!(error instanceof z.ZodError) || !issue?.message) return "Invalid request data.";

  const { code, path } = issue;
  const field = path.map((key, index) =>
    typeof key === "number" ? `[${key}]` : index ? `.${key}` : key
  ).join("") || "the request body";

  if (code === "invalid_type") {
    return `${valueTypes[issue.expected] || "A valid value"} is required for ${field}.`;
  }

  // Keep the explanations supplied by GridCraft's schemas.
  if (code === "custom" || issue.message !== defaultMessage(issue)) return issue.message;

  if (path[0] === "cells" && typeof path[1] === "number") {
    return `${field} must be a hex color or null.`;
  }
  if (code === "too_small" || code === "too_big") {
    const count = issue.minimum ?? issue.maximum;
    const limit = code === "too_small" ? "at least" : "at most";
    if (issue.origin === "number") return `${field} must be ${limit} ${count}.`;
    const unit = issue.origin === "string" ? "character" : "item";
    return `${field} must contain ${limit} ${count} ${unit}${count === 1 ? "" : "s"}.`;
  }
  if (code === "invalid_value") {
    return `${field} must be ${issue.values.join(" or ")}.`;
  }
  return `Invalid value for ${field}.`;
}
