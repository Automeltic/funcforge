import { cn } from '@/lib/cn';

describe('cn', () => {
  it('joins truthy classes', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b');
  });
  it('handles empty', () => {
    expect(cn()).toBe('');
  });
});