import { describe, expect, it } from 'vitest';
import { AppService } from '../src/app.service.js';

describe('AppService', () => {
  it('returns a health payload', () => {
    const service = new AppService();
    expect(service.getHealth()).toEqual({
      ok: true,
      service: 'chat-im-server',
    });
  });
});
