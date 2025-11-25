const models = [
  'claude-opus-4.5',
  'claude-3.5',
  'claude-3.5-mini',
  'claude-3.5-sonnet-20241022',
  'claude-2',
  'claude-instant',
  'claude-3o-mini'
];

const key = Deno.env.get('ANTHROPIC_API_KEY');
if (!key) {
  console.error('ANTHROPIC_API_KEY not set in environment');
  Deno.exit(2);
}

for (const model of models) {
  try {
    console.log(`Trying model: ${model}`);
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({ model, max_tokens: 1, messages: [{ role: 'user', content: 'ping' }] })
    });

    if (resp.ok) {
      console.log(`OK — working model: ${model}`);
      Deno.exit(0);
    } else {
      const txt = await resp.text();
      console.log(`Model ${model} -> status ${resp.status}: ${txt}`);
    }
  } catch (err) {
    console.log(`Model ${model} -> fetch error: ${(err as Error).message}`);
  }
}

console.error('No working model found from probe list');
Deno.exit(1);
