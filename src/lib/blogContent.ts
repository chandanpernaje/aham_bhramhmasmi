export interface Block { type: 'h' | 'p' | 'quote' | 'li'; text: string }

/** Light markup used by the admin editor:
 *  "## Heading", "> quote", "- list item", blank line = new paragraph. */
export function parseBlogContent(content: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of content.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const lines = chunk.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
    if (!lines.length) continue;
    let para: string[] = [];
    const flush = () => { if (para.length) { blocks.push({ type: 'p', text: para.join('\n') }); para = []; } };
    for (const line of lines) {
      const t = line.trim();
      if (/^#{1,3}\s+/.test(t)) { flush(); blocks.push({ type: 'h', text: t.replace(/^#{1,3}\s+/, '') }); }
      else if (/^>\s?/.test(t)) { flush(); blocks.push({ type: 'quote', text: t.replace(/^>\s?/, '') }); }
      else if (/^([-*•])\s+/.test(t)) { flush(); blocks.push({ type: 'li', text: t.replace(/^([-*•])\s+/, '') }); }
      else para.push(line);
    }
    flush();
  }
  return blocks;
}
