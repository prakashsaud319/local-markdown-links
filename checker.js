import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const ignored = new Set(['.git', 'node_modules']);

async function* markdownFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory() && !ignored.has(entry.name)) yield* markdownFiles(target);
    else if (entry.isFile() && /\.md$/i.test(entry.name)) yield target;
  }
}

// Keep newlines intact so diagnostics still point at the original source.
function stripCode(source) {
  return source.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gm,
    block => block.replace(/[^\n]/g, ' '))
    .replace(/`[^`\n]*`/g, code => ' '.repeat(code.length));
}

export async function checkDirectory(directory) {
  const root = path.resolve(directory);
  const problems = [];
  let files = 0;
  let checked = 0;
  for await (const file of markdownFiles(root)) {
    files++;
    const source = stripCode(await readFile(file, 'utf8'));
    const links = /!?\[[^\]\n]*\]\(\s*(<[^>\n]+>|[^\s)]+)(?:\s+["'][^\n]*?["'])?\s*\)/g;
    for (const match of source.matchAll(links)) {
      const href = match[1].replace(/^<|>$/g, '');
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) continue;
      checked++;
      const line = source.slice(0, match.index).split('\n').length;
      const report = reason => problems.push({ file: path.relative(root, file), line, href, reason });
      let decoded;
      try { decoded = decodeURIComponent(href.split(/[?#]/)[0]); }
      catch { report('Invalid URL encoding'); continue; }
      const target = href.startsWith('/')
        ? path.resolve(root, '.' + decoded)
        : path.resolve(path.dirname(file), decoded);
      try { await stat(target); }
      catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') report('Target does not exist');
        else throw error;
      }
    }
  }
  return { files, checked, problems };
}
