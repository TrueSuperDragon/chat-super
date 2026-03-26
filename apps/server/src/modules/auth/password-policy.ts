export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
export const PASSWORD_VALIDATION_MESSAGE = `密码至少 ${PASSWORD_MIN_LENGTH} 位，且需包含大小写字母和数字`;

export function isPasswordValid(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && PASSWORD_PATTERN.test(password);
}
