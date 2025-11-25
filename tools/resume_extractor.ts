export async function extractText(data: Uint8Array, filename: string): Promise<string> {
  const lower = filename.toLowerCase();

  // Text-like files
  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.json') || lower.endsWith('.csv')) {
    return new TextDecoder().decode(data);
  }

  // Try PDF
  if (lower.endsWith('.pdf')) {
    try {
      const pdfParseModule = await import('npm:pdf-parse');
      // pdf-parse can be exported in multiple shapes depending on bundler/interop.
      // We'll try several invocation patterns and fall back with a descriptive error.
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const nodeBuf = typeof Buffer !== 'undefined' ? Buffer.from(data) : data;

      const tryCall = async (fn: any) => {
        if (typeof fn === 'function') return await fn(nodeBuf);
        return null;
      };

      // Candidate call sites in order of likelihood
      const candidates = [
        // module itself if it's a function
        pdfParseModule,
        // default export
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        pdfParseModule.default,
        // sometimes nested default
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        pdfParseModule.default?.default,
        // named export `parse`
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        pdfParseModule.parse,
        // default.parse
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        pdfParseModule.default?.parse,
      ];

      for (const cand of candidates) {
        try {
          const result = await tryCall(cand);
          if (result && typeof result === 'object' && 'text' in result) {
            return result.text || '';
          }
        } catch (err) {
          // If a candidate throws, try the next; keep going
        }
      }

      // If we reached here, none of the candidates worked — surface module shape
      const shape = Object.keys(pdfParseModule).join(', ') || '<<no-keys>>';
      throw new Error(`pdf-parse import shape not callable; module keys: ${shape}`);
    } catch (err) {
      throw new Error(`PDF extraction error: ${(err as Error).message}`);
    }
  }

  // Try DOCX
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
    try {
      const mammothModule = await import('npm:mammoth');
      // Normalize module (some shapes put convertToHtml on default)
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const mammoth = mammothModule.default ?? mammothModule;
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const res = await mammoth.convertToHtml({ buffer: typeof Buffer !== 'undefined' ? Buffer.from(data) : data });
      // Convert HTML to text (quick-and-dirty)
      const html = res.value || '';
      return html.replace(/<[^>]*>/g, '\n');
    } catch (err) {
      throw new Error(`DOCX extraction error: ${(err as Error).message}`);
    }
  }

  // Unknown binary type: try decoding as UTF-8 text as last resort
  try {
    return new TextDecoder().decode(data);
  } catch (err) {
    throw new Error('Unsupported file type and text decoding failed');
  }
}
