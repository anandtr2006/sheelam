// Pure: no React Native imports, so node --test can run it.

/**
 * GitHub's generated release notes, made readable: no Markdown marks, links,
 * "by @someone in …" credits or the "Full Changelog" line.
 */
export function cleanNotes(body: string): string {
  const lines = body
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^#+\s*what'?s changed/i.test(l) && !/full changelog/i.test(l) && !/^#+\s*new contributors/i.test(l) && !/made their first contribution/i.test(l))
    .map((l) =>
      l
        .replace(/^#+\s*/, '')
        .replace(/^[*-]\s+/, '• ')
        .replace(/\s+by @[\w-]+ in https?:\/\/\S+/i, '')
        .replace(/\s*\(v\d+\.\d+\.\d+\)/i, '')
        .replace(/\s*\(#\d+\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/\*\*|__|`/g, '')
        .trim(),
    )
    .filter((l) => l && l !== '•');
  return lines.join('\n');
}
