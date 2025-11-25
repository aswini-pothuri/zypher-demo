import { serve } from "https://deno.land/std@0.203.0/http/server.ts";

const PORT = 8000;
const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
const mockMode = !anthropicKey;

// Store uploaded file content temporarily (binary-safe)
type StoredFile = { mime: string; data: Uint8Array };
const uploadedFiles: Record<string, StoredFile> = {};

async function handleRequest(req: Request): Promise<Response> {
  const { pathname } = new URL(req.url);

  if (pathname === "/" || pathname === "/index.html") {
    // Serve the UI
    try {
      const html = await Deno.readTextFile("./ui/index.html");
      return new Response(html, { headers: { "content-type": "text/html" } });
    } catch {
      return new Response("UI not found", { status: 404 });
    }
  }

  if (pathname === "/upload" && req.method === "POST") {
    // Handle file upload
    try {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return new Response(JSON.stringify({ error: "No file uploaded" }), { status: 400 });
      }
      // Read binary data and store as Uint8Array (keeps PDFs/DOCX intact)
      const ab = await file.arrayBuffer();
      const data = new Uint8Array(ab);
      uploadedFiles[file.name] = { mime: file.type || "", data };
      return new Response(JSON.stringify({ success: true, filename: file.name }), {
        headers: { "content-type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
    }
  }

  if (pathname === "/ask" && req.method === "POST") {
    // Handle Q&A with Anthropic
    try {
      const body = await req.json();
      const { question, filename } = body;
      if (!question || !filename) {
        return new Response(JSON.stringify({ error: "Missing question or filename" }), { status: 400 });
      }
      if (!uploadedFiles[filename]) {
        return new Response(JSON.stringify({ error: "File not found. Please upload first." }), { status: 400 });
      }

      if (mockMode) {
        // Mock mode: basic file metadata and guidance
        const stored = uploadedFiles[filename];
        const sizeKb = Math.round((stored.data.length / 1024) * 10) / 10;
        let response = `[MOCK MODE] Resume Analysis (mock):\n- Filename: ${filename}\n- Type: ${stored.mime || "unknown"}\n- Size: ${sizeKb} KB\n`;
        // If it's text-like, show a small preview
        if (/text|json|markdown|plain/.test(stored.mime) || /\.(txt|md|json)$/.test(filename.toLowerCase())) {
          const text = new TextDecoder().decode(stored.data);
          const preview = text.slice(0, 1000);
          const lines = text.split("\n").length;
          response += `- Lines: ${lines}\n\nPreview:\n${preview}\n`;
        } else {
          response += `\nNote: This is a binary resume file (PDF/DOCX). In REAL mode the server will extract text and answer questions about the resume.\n`;
        }
        response += `\nQuestion: "${question}"\n\nNote: Set ANTHROPIC_API_KEY to use real Anthropic analysis.`;
        return new Response(JSON.stringify({ answer: response }), {
          headers: { "content-type": "application/json" }
        });
      }

      // Real mode: Call Anthropic API directly with file context
      if (!anthropicKey) {
        return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY not set" }), { status: 500 });
      }

      console.log(`🤖 Processing with Anthropic: "${question}"`);
      const stored = uploadedFiles[filename];

      // Use the demo Zypher agent to run MCP tool + LLM. The MCP tool provides
      // raw uploaded files (base64) to the agent; no server-side extraction is done.
      try {
        const { provideFiles } = await import("./tools/file_provider.ts");
        const files = provideFiles(uploadedFiles);
        const { runZypherAgent } = await import("./tools/zypher_agent.ts");
        const res = await runZypherAgent(question, files, anthropicKey ?? undefined);
        // Log tool call trace for demo visibility
        for (const t of res.toolCalls) console.log(`tool: ${t.name} - ${t.info}`);
        return new Response(JSON.stringify({ answer: res.answer }), { headers: { "content-type": "application/json" } });
      } catch (err) {
        const errMsg = (err as Error).message;
        console.error(`Agent error: ${errMsg}`);
        return new Response(JSON.stringify({ error: errMsg }), { status: 500, headers: { "content-type": "application/json" } });
      }
    } catch (err) {
      const errMsg = (err as Error).message;
      console.error(`❌ Error: ${errMsg}`);
      return new Response(JSON.stringify({ error: errMsg }), { status: 500 });
    }
  }

  return new Response("Not found", { status: 404 });
}

console.log(`\n🚀 Zypher + MCP Demo Server`);
console.log(`📍 Running on http://localhost:${PORT}`);
console.log(`🔧 Mode: ${mockMode ? "MOCK (no API key set)" : "REAL (using Anthropic)"}\n`);

// Start server. The demo includes a Zypher-like agent at `tools/zypher_agent.ts`
// that calls the MCP extractor tool and Anthropic. Server will use that agent
// for `/ask` requests.
serve(handleRequest, { port: PORT });
