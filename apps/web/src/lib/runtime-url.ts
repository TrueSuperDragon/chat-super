const ABSOLUTE_URL_PATTERN = /^[a-z][a-z\d+\-.]*:\/\//i;
const PROTOCOL_RELATIVE_URL_PATTERN = /^\/\//;
const HOST_WITHOUT_PROTOCOL_PATTERN =
  /^(localhost|[\w.-]+\.[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3})(:\d+)?(\/.*)?$/i;

const toAbsoluteUrl = (value: string): string => {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return '';
  }

  if (ABSOLUTE_URL_PATTERN.test(trimmedValue) || PROTOCOL_RELATIVE_URL_PATTERN.test(trimmedValue)) {
    return trimmedValue;
  }

  if (HOST_WITHOUT_PROTOCOL_PATTERN.test(trimmedValue)) {
    return `${window.location.protocol}//${trimmedValue}`;
  }

  return new URL(trimmedValue, window.location.origin).toString();
};

export const resolveApiBaseUrl = (envValue?: string): string => {
  if (!envValue?.trim()) {
    return '/api';
  }

  const normalizedValue = envValue.trim();
  if (normalizedValue.startsWith('/')) {
    return normalizedValue;
  }

  return toAbsoluteUrl(normalizedValue);
};

export const resolveSocketEndpoint = (envValue?: string): string => {
  if (!envValue?.trim()) {
    return window.location.origin;
  }

  return toAbsoluteUrl(envValue);
};
