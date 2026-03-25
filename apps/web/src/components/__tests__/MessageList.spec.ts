import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MessageList from '../MessageList.vue';
import type { Conversation, Message } from '@/types';

const createConversation = (): Conversation => ({
  id: 'c1',
  type: 'DIRECT',
  title: 'Alice',
  avatarUrl: null,
  members: [],
  latestMessage: null,
  unreadCount: 0,
});

const createMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 'm1',
  conversationId: 'c1',
  senderId: 'u1',
  sender: {
    id: 'u1',
    username: 'alice',
    displayName: 'Alice',
    avatarUrl: null,
    joinTime: new Date().toISOString(),
  },
  type: 'TEXT',
  content: 'hello',
  clientMessageId: 'm1',
  attachment: null,
  replyToMessage: null,
  recalledAt: null,
  sequence: 1,
  createdAt: new Date().toISOString(),
  status: 'sent',
  ...overrides,
});

const mountMessageList = (messages: Message[]) =>
  mount(MessageList, {
    props: {
      conversation: createConversation(),
      currentUserId: 'u1',
      hasMore: false,
      loadingMore: false,
      forceScrollToken: 0,
      messages,
      contacts: [],
    },
  });

const flushMessageListLayout = async (): Promise<void> => {
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

describe('MessageList', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(performance.now());
      return 1;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the reply preview and voice message metadata', () => {
    const wrapper = mountMessageList([
      createMessage({
        type: 'VOICE',
        content: 'voice.aac',
        attachment: {
          id: 'a1',
          fileName: 'voice.aac',
          mimeType: 'audio/aac',
          size: 100,
          publicUrl: '/uploads/voice.aac',
        },
        replyToMessage: {
          id: 'm0',
          content: 'hello',
          sender: {
            id: 'u2',
            username: 'bob',
            displayName: 'Bob',
          },
          recalledAt: null,
        },
      }),
    ]);

    expect(wrapper.text()).toContain('hello');
    expect(wrapper.text()).toContain('voice.aac');
    expect(wrapper.text()).toContain('音频');
    expect(wrapper.text()).toContain('AAC');
    expect(wrapper.text()).toContain('下载');
  });

  it('sticks to the latest message when the user is already near the bottom', async () => {
    const firstMessage = createMessage();
    const wrapper = mountMessageList([firstMessage]);
    const listElement = wrapper.find('.message-list').element as HTMLDivElement;

    let scrollTop = 58;
    let scrollHeight = 360;

    Object.defineProperty(listElement, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    Object.defineProperty(listElement, 'clientHeight', {
      configurable: true,
      get: () => 300,
    });
    Object.defineProperty(listElement, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeight,
    });

    await flushMessageListLayout();

    const updatePromise = wrapper.setProps({
      messages: [firstMessage, createMessage({ id: 'm2', clientMessageId: 'm2', sequence: 2, content: 'world' })],
    });
    scrollHeight = 460;
    await updatePromise;
    await flushMessageListLayout();

    expect(scrollTop).toBe(460);
  });

  it('preserves the viewport when loading older history', async () => {
    const secondMessage = createMessage({ id: 'm2', clientMessageId: 'm2', sequence: 2 });
    const thirdMessage = createMessage({ id: 'm3', clientMessageId: 'm3', sequence: 3, content: 'latest' });
    const wrapper = mountMessageList([secondMessage, thirdMessage]);
    const listElement = wrapper.find('.message-list').element as HTMLDivElement;

    let scrollTop = 120;
    let scrollHeight = 360;

    Object.defineProperty(listElement, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    Object.defineProperty(listElement, 'clientHeight', {
      configurable: true,
      get: () => 300,
    });
    Object.defineProperty(listElement, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeight,
    });

    await flushMessageListLayout();

    const updatePromise = wrapper.setProps({
      messages: [createMessage({ id: 'm1', clientMessageId: 'm1', sequence: 1, content: 'older' }), secondMessage, thirdMessage],
    });
    scrollHeight = 520;
    await updatePromise;
    await flushMessageListLayout();

    expect(scrollTop).toBe(280);
  });

  it('keeps aligned to the real bottom after an attachment image finishes loading', async () => {
    const wrapper = mountMessageList([
      createMessage({
        attachment: {
          id: 'a1',
          fileName: 'photo.png',
          mimeType: 'image/png',
          size: 100,
          publicUrl: '/uploads/photo.png',
        },
      }),
    ]);
    const listElement = wrapper.find('.message-list').element as HTMLDivElement;

    let scrollTop = 60;
    let scrollHeight = 360;

    Object.defineProperty(listElement, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    Object.defineProperty(listElement, 'clientHeight', {
      configurable: true,
      get: () => 300,
    });
    Object.defineProperty(listElement, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeight,
    });

    await flushMessageListLayout();

    scrollHeight = 520;
    await wrapper.find('.message-image img').trigger('load');
    await flushMessageListLayout();

    expect(scrollTop).toBe(520);
  });

  it('shows sent messages as delivered instead of read by default', () => {
    const wrapper = mountMessageList([createMessage({ status: 'sent' })]);

    expect(wrapper.text()).toContain('已送达');
    expect(wrapper.text()).not.toContain('已读');
  });
});
