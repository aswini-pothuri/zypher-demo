import { extractText } from "../tools/resume_extractor.ts";

if (Deno.args.length === 0) {
  console.error("Usage: deno run --allow-read scripts/test_extractor_file.ts <path-to-file>");
  Deno.exit(2);
}

const path = Deno.args[0];

try {
  const data = await Deno.readFile(path);
  console.log(`Read file: ${path} (${data.length} bytes)`);
  const text = await extractText(data, path);
  console.log("--- Extracted text (first 2000 chars) ---\n", text.slice(0, 2000));
} catch (err) {
  console.error("Extraction failed:", (err as Error).message);
  Deno.exit(1);
}
