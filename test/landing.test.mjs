import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const page = readFileSync(join(root, 'app/page.tsx'), 'utf8');
const layout = readFileSync(join(root, 'app/layout.tsx'), 'utf8');
const css = readFileSync(join(root, 'app/globals.css'), 'utf8');

test('landing exposes a skip link and a focusable main landmark', () => {
  assert.match(page, /className="skip-link" href="#main"/);
  assert.match(page, /<main id="main" className="hero" tabIndex=\{-1\}>/);
  assert.match(css, /\.skip-link:focus\s*\{[^}]*top:/s);
  assert.match(css, /:focus-visible\s*\{/);
});

test('landing code card lines stay short enough to avoid horizontal clipping', () => {
  const match = /<pre>\{`([\s\S]*?)`\}<\/pre>/.exec(page);
  assert.ok(match, 'expected a <pre> code card on the landing page');
  const lines = match[1].split('\n');
  for (const line of lines) {
    assert.ok(line.length <= 52, `line is ${line.length} chars: ${line}`);
  }
});

test('landing copy names the template stack and managed auth handler', () => {
  assert.match(layout, /title: 'AnyOAuth Next\.js Template'/);
  assert.match(page, /Next\.js 16 · Cloudflare Workers · D1/);
  assert.match(page, /managed handler owns login, callback/);
  assert.match(page, /<LoginButtons \/>/);
});
