# Zypher + MCP Demo

A basic demo showcasing Zypher Agent with MCP tools for file analysis and Q&A.

## Quick Start

Run the server:

```bash
MOCK=true deno run --allow-net --allow-read --allow-env server.ts
```

Open **http://localhost:8000** in your browser.

1. Upload a pdf file
2. Ask a question about it
3. See the response

## Files

- `server.ts` - HTTP server
- `ui/index.html` - Web interface
- `deno.json` - Deno config
- `sample.txt` - Test file

## Using Anthropic (real mode)

1. Create a `.env` file at the project root with your Anthropic key:

```bash
# In `./.env`
ANTHROPIC_API_KEY=your-anthropic-key-here
```

2. Load the key into your shell and run the server (macOS / zsh):

```bash
export $(cat .env | xargs)
deno run --allow-net --allow-read --allow-env server.ts
```

Alternatively, set the `ANTHROPIC_API_KEY` environment variable directly when running:

```bash
ANTHROPIC_API_KEY="your-key" deno run --allow-net --allow-read --allow-env server.ts
```

When `ANTHROPIC_API_KEY` is present the server runs in REAL mode and will call Anthropic.
