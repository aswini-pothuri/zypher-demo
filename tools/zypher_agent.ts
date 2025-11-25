// Demo Zypher-like agent helper for the demo environment.
//
// Purpose: provide a minimal, deterministic "agent" that demonstrates how a
// Zypher agent would call MCP tools (here the `FileProvider`) and then call
// the Anthropic LLM to answer user questions. This agent accepts raw files
// (base64) from the MCP tool and sends them to the model (no server-side
// extraction is performed).

type AgentResult = { answer: string; toolCalls: Array<{ name: string; info: string }> };

export async function runZypherAgent(question: string, files: Array<{ filename: string; mime: string; base64: string }>, anthropicKey?: string): Promise<AgentResult> {
  const toolCalls: Array<{ name: string; info: string }> = [];

  // Tool call: FileProvider
  toolCalls.push({ name: 'FileProvider', info: `Provided ${files.length} files to agent` });

  // Build a prompt that includes file names and base64 payloads (no extraction)
  let fileSections = '';
  for (const f of files) {
    fileSections += `\n---FILE: ${f.filename} (${f.mime})\n<<BASE64_START>>\n${f.base64}\n<<BASE64_END>>\n`;
  }

  if (!anthropicKey) {
    // Mock behavior: acknowledge files and prompt
    const mockAnswer = `[MOCK AGENT] Received ${files.length} files: ${files.map((f) => f.filename).join(', ')}. Question: ${question}`;
    return { answer: mockAnswer, toolCalls };
  }

  const prompt = `You are an assistant. The following uploaded files are provided to you (base64-encoded). Do NOT perform offline parsing before answering; rely only on the information you can glean from the provided content.\n${fileSections}\nUser question: ${question}\n\nAnswer concisely based on the provided files.`;

  const modelName = Deno.env.get('ANTHROPIC_MODEL') || 'claude-3o-mini';

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({ model: modelName, max_tokens: 1024, messages: [{ role: 'user', content: prompt }] })
  });

  if (!resp.ok) {
    const errText = await resp.text();
    if (resp.status === 404) {
      throw new Error(`Anthropic model not found: ${modelName}. Set ANTHROPIC_MODEL to a valid model (or check your Anthropic account). API response: ${errText}`);
    }
    throw new Error(`Anthropic API error: ${resp.status} - ${errText}`);
  }
  const data = await resp.json();
  const answer = data?.content?.[0]?.text ?? '';
  toolCalls.push({ name: 'Anthropic', info: `Model returned ${answer.length} chars` });
  return { answer, toolCalls };
}

export default { runZypherAgent };
