import { describe, expect, it } from 'vitest';
import { analyzePassword } from '../password-policy';

describe('analyzePassword', () => {
  it('rejects passwords missing required character classes', () => {
    const result = analyzePassword('password');

    expect(result.isValid).toBe(false);
    expect(result.level).toBe(1);
  });

  it('marks valid passwords as medium by default', () => {
    const result = analyzePassword('Password1');

    expect(result.isValid).toBe(true);
    expect(result.level).toBe(2);
  });

  it('marks longer or special-character passwords as strong', () => {
    const result = analyzePassword('Password1!');

    expect(result.isValid).toBe(true);
    expect(result.level).toBe(3);
  });
});
