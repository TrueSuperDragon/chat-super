import { describe, expect, it } from 'vitest';
import { buildDirectConversationKey } from '../src/modules/conversations/utils/build-direct-conversation-key.js';

describe('buildDirectConversationKey', () => {
  it('returns the same key regardless of user order', () => {
    expect(buildDirectConversationKey('user-b', 'user-a')).toBe('user-a:user-b');
    expect(buildDirectConversationKey('user-a', 'user-b')).toBe('user-a:user-b');
  });
});
