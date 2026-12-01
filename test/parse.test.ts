import { describe, expect, it } from 'vitest';
import { artifactPrompt, guessKind, splitArtifact, validateArtifact, samples } from '../src/index';

describe('guessKind', () => {
  it.each([
    ['Make a 4-slide deck on my spending', 'slides'],
    ['Put it in a PowerPoint presentation', 'slides'],
    ['Draft a Q1 budget', 'sheet'],
    ['Export to Excel', 'sheet'],
    ['Build a dashboard of my portfolio', 'dashboard'],
    ['Visualize my returns', 'dashboard'],
    ['Why did my spending go up?', null],
  ])('%s → %s', (q, k) => expect(guessKind(q)).toBe(k));
});

describe('splitArtifact', () => {
  const art = JSON.stringify(samples.dashboard);
  it('extracts the block and keeps the prose', () => {
    const r = splitArtifact(`Up **10%** YTD.\n\n\`\`\`artifact\n${art}\n\`\`\`\nMore text.`);
    expect(r.artifact?.type).toBe('dashboard');
    expect(r.text).toBe('Up **10%** YTD.\n\nMore text.');
    expect(r.error).toBeUndefined();
  });
  it('supports a custom fence tag', () => {
    expect(splitArtifact('```ledger-artifact\n' + art + '\n```', 'ledger-artifact').artifact?.type).toBe('dashboard');
    expect(splitArtifact('```ledger-artifact\n' + art + '\n```').artifact).toBeNull();
  });
  it('returns text unchanged when there is no block', () => {
    expect(splitArtifact('hello')).toEqual({ text: 'hello', artifact: null });
  });
  it('reports invalid JSON and unknown types', () => {
    expect(splitArtifact('```artifact\n{nope\n```').error).toMatch(/Could not read/);
    expect(splitArtifact('```artifact\n{"type":"video"}\n```').error).toMatch(/unknown type/);
  });
});

describe('validateArtifact', () => {
  it('accepts the samples', () => {
    for (const a of Object.values(samples)) expect(validateArtifact(a)).toEqual([]);
  });
  it('flags missing sheet parts', () => {
    expect(validateArtifact({ type: 'sheet' })).toContain('sheets is missing');
    expect(validateArtifact({ type: 'sheet', sheets: [{ rows: [] }] })).toContain('sheets[0].columns must be an array');
  });
});

it('artifactPrompt names the fence', () => {
  expect(artifactPrompt('my-block')).toContain('info string is my-block');
});
