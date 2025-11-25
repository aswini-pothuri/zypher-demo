import { extractText } from "../tools/resume_extractor.ts";
import { readFileStr } from "https://deno.land/std@0.203.0/fs/mod.ts";

async function run() {
  try {
    // Read sample.txt as bytes
    const path = new URL("../sample.txt", import.meta.url).pathname;
    const data = await Deno.readFile(path);
    console.log("Read sample.txt (bytes):", data.length, "bytes");

    const text = await extractText(data, "sample.txt");
    console.log("--- Extracted text (first 1000 chars) ---\n", text.slice(0, 1000));
  } catch (err) {
    console.error("Test failed:", (err as Error).message);
    console.error(err);
  }
}

run();
