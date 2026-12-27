import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { USER_SECTIONS } from '../../website/scripts/doc-map.mjs';

/**
 * The panel links out to the docs site from `panel-icons.ts`. A URL that names no
 * page of the site is a 404 for the user, and the site build cannot catch it
 * because the link lives in the panel source, not in Markdown. This check maps
 * each URL to a route of the site: the introduction page, or a guide page that
 * `USER_SECTIONS` lists.
 */

const repo = process.cwd();
const SITE = 'https://prestomation.github.io/ha-home-keeper';
const source = readFileSync(
  resolve(repo, 'custom_components/home_keeper/frontend/src/panel-icons.ts'),
  'utf8',
);
const urls = [...source.matchAll(new RegExp(`'(${SITE}/[^']*)'`, 'g'))].map((m) => m[1]);
const routes = new Set(['/docs/intro', ...USER_SECTIONS.map((s) => `/docs/guide/${s.slug}`)]);

describe('docs links in the panel', () => {
  it('finds the docs links of the panel', () => {
    expect(urls.length).toBeGreaterThan(1);
  });

  it('points each docs link at a page of the docs site', () => {
    const missing = urls.filter((url) => {
      const path = url.slice(SITE.length).split('#')[0];
      return !routes.has(path);
    });
    expect(missing).toEqual([]);
  });
});
