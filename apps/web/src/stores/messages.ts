import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiClient } from '@/lib/api';
import type { Message, MessageListResponse } from '@/types';

const INITIAL_MESSAGE_PAGE_SIZE = 10;
const HISTORY_MESSAGE_PAGE_SIZE = 30;

const getFetchedMessageStatus = (incomingMessage: Message, currentMessage?: Message): Message['status'] => {
  if (currentMessage?.status === 'read') {
    return 'read';
  }

  return incomingMessage.status ?? 'sent';
};

export const useMessagesStore = defineStore('messages', () => {
  const byConversationId = ref<Record<string, Message[]>>({});
  const hasMoreByConversationId = ref<Record<string, boolean>>({});
  const loading = ref(false);

  const getMessages = (conversationId: string): Message[] => {
    return byConversationId.value[conversationId] ?? [];
  };

  const hasMore = (conversationId: string): boolean => {
    return hasMoreByConversationId.value[conversationId] ?? false;
  };

  const fetchMessages = async (
    conversationId: string,
    options?: {
      beforeSequence?: number;
      limit?: number;
    },
  ): Promise<void> => {
    loading.value = true;
    try {
      const response = await apiClient.get<MessageListResponse>(`/messages/${conversationId}`, {
        params: {
          ...(options?.beforeSequence ? { beforeSequence: options.beforeSequence } : {}),
          limit: options?.limit ?? (options?.beforeSequence ? HISTORY_MESSAGE_PAGE_SIZE : INITIAL_MESSAGE_PAGE_SIZE),
        },
      });
      const currentMessages = byConversationId.value[conversationId] ?? [];
      const nextMessages = response.data.items;
      byConversationId.value[conversationId] = options?.beforeSequence ? [...nextMessages, ...currentMessages] : nextMessages;
      hasMoreByConversationId.value[conversationId] = response.data.hasMore;
    } finally {
      loading.value = false;
    }
  };

  const appendMessage = (conversationId: string, message: Message): void => {
    const currentMessages = byConversationId.value[conversationId] ?? [];
    const existingMessage = currentMessages.find((item) => item.id === message.id || item.clientMessageId === message.clientMessageId);
    if (existingMessage) {
      byConversationId.value[conversationId] = currentMessages.map((item) =>
        item.id === message.id || item.clientMessageId === message.clientMessageId
          ? { ...message, status: getFetchedMessageStatus(message, existingMessage) }
          : item,
      );
      return;
    }
    byConversationId.value[conversationId] = [...currentMessages, { ...message, status: getFetchedMessageStatus(message) }];
  };

  const appendOptimisticMessage = (conversationId: string, message: Message): void => {
    const currentMessages = byConversationId.value[conversationId] ?? [];
    byConversationId.value[conversationId] = [...currentMessages, message];
  };

  const markMessageFailed = (conversationId: string, clientMessageId: string): void => {
    byConversationId.value[conversationId] = (byConversationId.value[conversationId] ?? []).map((message) =>
      message.clientMessageId === clientMessageId ? { ...message, status: 'failed' } : message,
    );
  };

  const replaceMessage = (conversationId: string, message: Message): void => {
    byConversationId.value[conversationId] = (byConversationId.value[conversationId] ?? []).map((item) =>
      item.id === message.id ? { ...message, status: getFetchedMessageStatus(message, item) } : item,
    );
  };

  const markMessagesReadThrough = (conversationId: string, messageId: string, currentUserId: string): void => {
    const currentMessages = byConversationId.value[conversationId] ?? [];
    const targetMessage = currentMessages.find((message) => message.id === messageId);
    if (!targetMessage) {
      return;
    }

    byConversationId.value[conversationId] = currentMessages.map((message) => {
      if (message.senderId !== currentUserId || message.sequence > targetMessage.sequence) {
        return message;
      }

      if (message.status === 'sending' || message.status === 'failed') {
        return message;
      }

      return {
        ...message,
        status: 'read',
      };
    });
  };

  return {
    byConversationId,
    hasMoreByConversationId,
    loading,
    getMessages,
    hasMore,
    fetchMessages,
    appendMessage,
    appendOptimisticMessage,
    markMessageFailed,
    replaceMessage,
    markMessagesReadThrough,
  };
});
