import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useSocketStore = defineStore('socket', () => {
  const isConnected = ref(false);
  const reconnecting = ref(false);
  const onlineUserIds = ref<string[]>([]);

  const setConnected = (value: boolean): void => {
    isConnected.value = value;
  };

  const setReconnecting = (value: boolean): void => {
    reconnecting.value = value;
  };

  const setOnlineUsers = (userIds: string[]): void => {
    onlineUserIds.value = Array.from(new Set(userIds));
  };

  const updateUserPresence = (userId: string, status: 'online' | 'offline'): void => {
    if (status === 'online') {
      if (!onlineUserIds.value.includes(userId)) {
        onlineUserIds.value = [...onlineUserIds.value, userId];
      }
      return;
    }

    onlineUserIds.value = onlineUserIds.value.filter((id) => id !== userId);
  };

  return {
    isConnected,
    reconnecting,
    onlineUserIds,
    setConnected,
    setReconnecting,
    setOnlineUsers,
    updateUserPresence,
  };
});
