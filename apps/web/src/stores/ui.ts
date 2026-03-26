import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Message } from '@/types';

export const useUiStore = defineStore('ui', () => {
  const replyingMessage = ref<Message | null>(null);

  const setReplyingMessage = (message: Message | null): void => {
    replyingMessage.value = message;
  };

  return {
    replyingMessage,
    setReplyingMessage,
  };
});
