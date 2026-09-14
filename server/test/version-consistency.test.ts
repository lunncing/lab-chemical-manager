import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { version: string };
const readme = readFileSync(new URL('README.md', root), 'utf8');
const numericVersion = (value: string) => value.split('.').map(Number);
const zipMatches = [...readme.matchAll(/lab-chemical-manager-v(\d+\.\d+\.\d+)-windows-deploy\.zip/g)];
const zipDiagnostic = 'README.md deployment filenames: ' + (zipMatches.map(([name]) => name).join(', ') || '(none)') + '; package.json version: ' + version;

describe('version consistency', () => {
  it('1: package.json version has three numeric components', () => {
    expect(version, 'package.json version ' + JSON.stringify(version) + ' must have format MAJOR.MINOR.PATCH').toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('2: README.md has one release version line matching package.json', () => {
    const lines = [...readme.matchAll(/^当前发布版本：\*\*[Vv](\d+\.\d+\.\d+)\*\*[（(][^\r\n]*[）)][ \t]*\r?$/gm)];
    const diagnostic = 'README.md release versions: ' + (lines.map((match) => match[1]).join(', ') || '(no valid release line)') + '; package.json version: ' + version;
    expect(lines, diagnostic).toHaveLength(1);
    expect(numericVersion(lines[0][1]), diagnostic).toEqual(numericVersion(version));
  });

  it('3: README.md has exactly one Windows deployment zip matching package.json', () => {
    expect(zipMatches, zipDiagnostic).toHaveLength(1);
    expect(numericVersion(zipMatches[0][1]), zipDiagnostic).toEqual(numericVersion(version));
  });

  it('4: release notes exist for the package.json version', () => {
    const [major, minor, patch] = numericVersion(version);
    const path = 'docs/RELEASE_NOTES_V' + major + '_' + minor + (patch === 0 ? '' : '_' + patch) + '.md';
    expect(existsSync(fileURLToPath(new URL(path, root))), path + ' is missing for package.json version ' + version).toBe(true);
  });

  it('5: README.md contains no stale Windows deployment zip examples', () => {
    const stale = zipMatches.filter((match) => numericVersion(match[1]).some((part, index) => part !== numericVersion(version)[index]));
    expect(stale.map(([name]) => name), zipDiagnostic).toEqual([]);
  });
});
