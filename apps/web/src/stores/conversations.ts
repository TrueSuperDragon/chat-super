import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { apiClient } from '@/lib/api';
import type { Conversation } from '@/types';

export const useConversationsStore = defineStore('conversations', () => {
  const items = ref<Conversation[]>([]);
  const activeConversationId = ref<string>('');

  const activeConversation = computed<Conversation | null>(() => {
    return items.value.find((conversation) => conversation.id === activeConversationId.value) ?? null;
  });

  const fetchConversations = async (): Promise<void> => {
    const response = await apiClient.get<Conversation[]>('/conversations');
    items.value = response.data;
    if (!activeConversationId.value && response.data.length > 0) {
      const firstConversation = response.data[0];
      if (firstConversation) {
        activeConversationId.value = firstConversation.id;
      }
    }
  };

  const setActiveConversation = (conversationId: string): void => {
    activeConversationId.value = conversationId;
  };

  const upsertConversation = (conversation: Conversation): void => {
    const index = items.value.findIndex((item) => item.id === conversation.id);
    if (index >= 0) {
      items.value[index] = conversation;
      return;
    }
    items.value.unshift(conversation);
  };

  const updateLatestMessage = (
    conversationId: string,
    latestMessage: Conversation['latestMessage'],
    options?: {
      incrementUnread?: boolean;
    },
  ): void => {
    const targetConversation = items.value.find((conversation) => conversation.id === conversationId);
    if (!targetConversation) {
      return;
    }

    targetConversation.latestMessage = latestMessage;
    if (options?.incrementUnread) {
      targetConversation.unreadCount += 1;
    }

    items.value = [...items.value].sort((left, right) => {
      const leftDate = left.latestMessage?.createdAt ?? '';
      const rightDate = right.latestMessage?.createdAt ?? '';
      return rightDate.localeCompare(leftDate);
    });
  };

  const replaceLatestMessage = (conversationId: string, latestMessage: Conversation['latestMessage']): void => {
    const targetConversation = items.value.find((conversation) => conversation.id === conversationId);
    if (!targetConversation || !targetConversation.latestMessage) {
      return;
    }

    if (targetConversation.latestMessage.id === latestMessage?.id) {
      targetConversation.latestMessage = latestMessage;
    }
  };

  const markConversationRead = (conversationId: string): void => {
    const targetConversation = items.value.find((conversation) => conversation.id === conversationId);
    if (targetConversation) {
      targetConversation.unreadCount = 0;
    }
  };

  return {
    items,
    activeConversationId,
    activeConversation,
    fetchConversations,
    setActiveConversation,
    upsertConversation,
    updateLatestMessage,
    replaceLatestMessage,
    markConversationRead,
  };
});
