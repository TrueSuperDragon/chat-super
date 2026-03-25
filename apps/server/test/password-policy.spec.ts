import { describe, expect, it } from 'vitest';
import { isPasswordValid } from '../src/modules/auth/password-policy.js';

describe('isPasswordValid', () => {
  it('requires uppercase, lowercase and number', () => {
    expect(isPasswordValid('password1')).toBe(false);
    expect(isPasswordValid('PASSWORD1')).toBe(false);
    expect(isPasswordValid('Password')).toBe(false);
  });

  it('accepts passwords matching the policy', () => {
    expect(isPasswordValid('Password1')).toBe(true);
    expect(isPasswordValid('Password1!')).toBe(true);
  });
});
