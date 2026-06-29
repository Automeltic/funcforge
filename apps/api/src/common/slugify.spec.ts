import { slugify } from './slugify';

describe('slugify', () => {
  it('lowercases and kebab-cases', () => {
    expect(slugify('FuncForge Inc')).toBe('funcforge-inc');
    expect(slugify('  Hello, World!  ')).toBe('hello-world');
  });
  it('trims to 64 chars', () => {
    expect(slugify('a'.repeat(100)).length).toBe(64);
  });
});