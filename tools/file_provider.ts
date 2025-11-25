// Provides uploaded files to the agent as base64 payloads (no extraction).
type StoredFile = { mime: string; data: Uint8Array };

function uint8ToBase64(uint8: Uint8Array): string {
  // convert in chunks to avoid stack limits
  const CHUNK_SIZE = 0x8000;
  let result = '';
  for (let i = 0; i < uint8.length; i += CHUNK_SIZE) {
    const chunk = uint8.subarray(i, i + CHUNK_SIZE);
    result += String.fromCharCode.apply(null, Array.from(chunk));
  }
  // btoa expects a binary string
  return btoa(result);
}

export function provideFiles(allFiles: Record<string, StoredFile>) {
  const out: Array<{ filename: string; mime: string; base64: string }> = [];
  for (const [filename, stored] of Object.entries(allFiles)) {
    out.push({ filename, mime: stored.mime || '', base64: uint8ToBase64(stored.data) });
  }
  return out;
}

export default { provideFiles };
