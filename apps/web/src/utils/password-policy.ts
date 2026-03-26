export const PASSWORD_MIN_LENGTH = 8;

export interface PasswordChecks {
  readonly hasUppercase: boolean;
  readonly hasLowercase: boolean;
  readonly hasNumber: boolean;
  readonly hasSpecialCharacter: boolean;
  readonly hasMinLength: boolean;
}

export interface PasswordAnalysis {
  readonly checks: PasswordChecks;
  readonly level: 0 | 1 | 2 | 3;
  readonly levelLabel: '' | '弱' | '中' | '强';
  readonly isValid: boolean;
  readonly validationMessage: string;
}

export function analyzePassword(password: string): PasswordAnalysis {
  const checks: PasswordChecks = {
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialCharacter: /[^A-Za-z\d]/.test(password),
    hasMinLength: password.length >= PASSWORD_MIN_LENGTH,
  };

  const isValid = checks.hasUppercase && checks.hasLowercase && checks.hasNumber && checks.hasMinLength;

  if (!password) {
    return {
      checks,
      level: 0,
      levelLabel: '',
      isValid: false,
      validationMessage: `密码至少 ${PASSWORD_MIN_LENGTH} 位，且需包含大小写字母和数字`,
    };
  }

  if (!isValid) {
    return {
      checks,
      level: 1,
      levelLabel: '弱',
      isValid,
      validationMessage: `密码至少 ${PASSWORD_MIN_LENGTH} 位，且需包含大小写字母和数字`,
    };
  }

  if (checks.hasSpecialCharacter || password.length >= 12) {
    return {
      checks,
      level: 3,
      levelLabel: '强',
      isValid,
      validationMessage: '',
    };
  }

  return {
    checks,
    level: 2,
    levelLabel: '中',
    isValid,
    validationMessage: '',
  };
}
