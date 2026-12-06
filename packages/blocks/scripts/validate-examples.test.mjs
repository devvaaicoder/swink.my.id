import test from "node:test";
import assert from "node:assert/strict";
import { createValidator, validateExamples } from "./validate-examples.mjs";

test("all repository examples pass page.schema.json", () => {
  const { count, failures } = validateExamples();
  assert.ok(count >= 5, `expected at least 5 niche examples, got ${count}`);
  assert.deepEqual(failures, []);
});

test("rejects documents violating page.schema.json", () => {
  const validate = createValidator();

  assert.equal(
    validate({
      version: 1,
      niche: "invalid",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [],
    }),
    false
  );

  assert.equal(
    validate({
      version: 1,
      niche: "dev",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [
        {
          id: "bad-link",
          type: "links",
          items: [{ label: "Insecure", url: "http://example.com" }],
        },
      ],
    }),
    false
  );

  assert.equal(
    validate({
      version: 1,
      niche: "dev",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [],
      extraField: true,
    }),
    false
  );
});
