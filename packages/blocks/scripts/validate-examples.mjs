import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const blocksDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const schemaPath = join(blocksDir, "page.schema.json");
const examplesDir = join(blocksDir, "examples");

export function createValidator() {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  return ajv.compile(schema);
}

export function validateExamples(dir = examplesDir) {
  const validate = createValidator();
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  if (files.length === 0) {
    throw new Error(`No example JSON files found in ${dir}`);
  }
  const failures = [];
  for (const file of files) {
    const doc = JSON.parse(readFileSync(join(dir, file), "utf8"));
    if (!validate(doc)) {
      failures.push({ file, errors: validate.errors ?? [] });
    }
  }
  return { count: files.length, failures };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { count, failures } = validateExamples();
  if (failures.length > 0) {
    for (const { file, errors } of failures) {
      console.error(`FAIL ${file}:`);
      for (const err of errors) {
        console.error(`  ${err.instancePath || "/"} ${err.message}`);
      }
    }
    process.exit(1);
  }
  console.log(`OK: ${count} example(s) match page.schema.json`);
}
