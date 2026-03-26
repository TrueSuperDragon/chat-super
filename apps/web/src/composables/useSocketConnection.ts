import { io, type Socket } from 'socket.io-client';
import { storeToRefs } from 'pinia';
import { useAuthStore } from '@/stores/auth';
import { useConversationsStore } from '@/stores/conversations';
import { useMessagesStore } from '@/stores/messages';
import { useSocketStore } from '@/stores/socket';
import { resolveSocketEndpoint } from '@/lib/runtime-url';
import type { Message } from '@/types';

let socket: Socket | null = null;
let socketRefreshPromise: Promise<string | null> | null = null;
let hasEstablishedSocketConnection = false;
const pendingMessageTimeouts = new Map<string, number>();
const pendingAckResolvers = new Map<string, { resolve: (messageId: string) => void; reject: (reason?: unknown) => void }>();

const ACK_TIMEOUT_MS = 10_000;
const resolveSocketUrl = (): string => resolveSocketEndpoint(import.meta.env.VITE_SOCKET_URL);

const getPendingMessageKey = (conversationId: string, clientMessageId: string): string =>
  `${conversationId}:${clientMessageId}`;

export const useSocketConnection = () => {
  const authStore = useAuthStore();
  const conversationsStore = useConversationsStore();
  const messagesStore = useMessagesStore();
  const socketStore = useSocketStore();
  const { activeConversationId } = storeToRefs(conversationsStore);

  const clearPendingMessageTimeout = (conversationId: string, clientMessageId: string): void => {
    const timeoutKey = getPendingMessageKey(conversationId, clientMessageId);
    const timeoutId = pendingMessageTimeouts.get(timeoutKey);
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      pendingMessageTimeouts.delete(timeoutKey);
    }
  };

  const schedulePendingMessageTimeout = (conversationId: string, clientMessageId: string): void => {
    clearPendingMessageTimeout(conversationId, clientMessageId);
    const timeoutKey = getPendingMessageKey(conversationId, clientMessageId);
    const timeoutId = window.setTimeout(() => {
      messagesStore.markMessageFailed(conversationId, clientMessageId);
      const pendingAckResolver = pendingAckResolvers.get(timeoutKey);
      if (pendingAckResolver) {
        pendingAckResolver.reject(new Error('消息确认超时'));
        pendingAckResolvers.delete(timeoutKey);
      }
      pendingMessageTimeouts.delete(timeoutKey);
    }, ACK_TIMEOUT_MS);
    pendingMessageTimeouts.set(timeoutKey, timeoutId);
  };

  const isSocketAuthError = (error: Error): boolean => {
    return error.message.includes('无效的访问令牌') || error.message.includes('Unauthorized');
  };

  const refreshSocketAuth = async (): Promise<string | null> => {
    if (socketRefreshPromise) {
      return socketRefreshPromise;
    }

    socketRefreshPromise = authStore.refreshTokens().finally(() => {
      socketRefreshPromise = null;
    });

    return socketRefreshPromise;
  };

  const connect = (): Socket | null => {
    if (!authStore.accessToken) {
      return null;
    }
    if (socket) {
      socket.auth = {
        token: authStore.accessToken,
      };
      if (!socket.connected && !socket.active) {
        socketStore.setReconnecting(hasEstablishedSocketConnection);
        socket.connect();
      }
      return socket;
    }

    socket = io(resolveSocketUrl(), {
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 5_000,
      timeout: 5_000,
      autoConnect: false,
      auth: {
        token: authStore.accessToken,
      },
    });

    socket.on('connect', () => {
      hasEstablishedSocketConnection = true;
      socketStore.setConnected(true);
      socketStore.setReconnecting(false);
      if (activeConversationId.value) {
        socket?.emit('conversation.sync', {
          conversationId: activeConversationId.value,
        });
      }
    });

    socket.on('disconnect', (reason) => {
      socketStore.setConnected(false);
      socketStore.setReconnecting(reason !== 'io client disconnect' && hasEstablishedSocketConnection);
    });

    socket.on('connect_error', async (error: Error) => {
      socketStore.setConnected(false);
      socketStore.setReconnecting(hasEstablishedSocketConnection);

      if (!isSocketAuthError(error)) {
        return;
      }

      const nextAccessToken = await refreshSocketAuth();
      if (!nextAccessToken || !socket) {
        disconnect();
        return;
      }

      socket.auth = {
        token: nextAccessToken,
      };
      socket.connect();
    });

    socket.io.on('reconnect_attempt', () => {
      if (socket) {
        socket.auth = {
          token: authStore.accessToken,
        };
      }
      socketStore.setReconnecting(hasEstablishedSocketConnection);
    });

    socket.io.on('reconnect', () => {
      socketStore.setConnected(true);
      socketStore.setReconnecting(false);
    });

    socket.io.on('reconnect_error', () => {
      socketStore.setConnected(false);
      socketStore.setReconnecting(hasEstablishedSocketConnection);
    });

    socket.io.on('reconnect_failed', () => {
      socketStore.setConnected(false);
      socketStore.setReconnecting(false);
    });

    socket.connect();

    socket.on('message.new', (message: Message) => {
      clearPendingMessageTimeout(message.conversationId, message.clientMessageId);
      messagesStore.appendMessage(message.conversationId, message);

      const isSelfMessage = message.senderId === authStore.user?.id;
      const isActiveConversation = activeConversationId.value === message.conversationId;
      const shouldIncrementUnread = !isSelfMessage && !isActiveConversation;

      conversationsStore.updateLatestMessage(message.conversationId, message, {
        incrementUnread: shouldIncrementUnread,
      });

      if (!isSelfMessage && isActiveConversation) {
        markRead(message.conversationId, message.id);
        conversationsStore.markConversationRead(message.conversationId);
      }
    });

    socket.on('message.recall', (message: Message) => {
      messagesStore.replaceMessage(message.conversationId, message);
      conversationsStore.replaceLatestMessage(message.conversationId, message);
    });

    socket.on('message.read', (payload: { conversationId: string; messageId: string; userId: string }) => {
      if (!authStore.user || payload.userId === authStore.user.id) {
        return;
      }

      const conversation = conversationsStore.items.find((item) => item.id === payload.conversationId);
      if (conversation?.type !== 'DIRECT') {
        return;
      }

      messagesStore.markMessagesReadThrough(payload.conversationId, payload.messageId, authStore.user.id);
    });

    socket.on('conversation.sync', (payload: { conversationId: string; messages: Message[] }) => {
      payload.messages.forEach((message) => {
        clearPendingMessageTimeout(payload.conversationId, message.clientMessageId);
        messagesStore.appendMessage(payload.conversationId, message);
      });
    });

    socket.on('message.ack', (payload: { conversationId: string; clientMessageId: string; messageId: string }) => {
      clearPendingMessageTimeout(payload.conversationId, payload.clientMessageId);
      const timeoutKey = getPendingMessageKey(payload.conversationId, payload.clientMessageId);
      const messages = messagesStore.getMessages(payload.conversationId);
      const targetMessage = messages.find((message) => message.clientMessageId === payload.clientMessageId);
      if (targetMessage) {
        messagesStore.appendMessage(payload.conversationId, {
          ...targetMessage,
          id: payload.messageId,
          status: 'sent',
        });
      }
      const pendingAckResolver = pendingAckResolvers.get(timeoutKey);
      if (pendingAckResolver) {
        pendingAckResolver.resolve(payload.messageId);
        pendingAckResolvers.delete(timeoutKey);
      }
    });

    socket.on('presence.snapshot', (payload: { userIds: string[] }) => {
      socketStore.setOnlineUsers(payload.userIds);
    });

    socket.on('presence.update', (payload: { userId: string; status: 'online' | 'offline' }) => {
      socketStore.updateUserPresence(payload.userId, payload.status);
    });

    return socket;
  };

  const disconnect = (): void => {
    pendingMessageTimeouts.forEach((timeoutId) => {
      window.clearTimeout(timeoutId);
    });
    pendingMessageTimeouts.clear();
    pendingAckResolvers.forEach(({ reject }) => {
      reject(new Error('连接已断开'));
    });
    pendingAckResolvers.clear();
    socket?.disconnect();
    socket = null;
    hasEstablishedSocketConnection = false;
    socketStore.setConnected(false);
    socketStore.setReconnecting(false);
    socketStore.setOnlineUsers([]);
  };

  const sendMessage = (payload: {
    conversationId: string;
    type: 'TEXT' | 'VOICE' | 'SYSTEM';
    content: string;
    clientMessageId: string;
    attachmentId?: string;
    replyToMessageId?: string;
  }): boolean => {
    const activeSocket = connect();
    if (!activeSocket) {
      return false;
    }

    schedulePendingMessageTimeout(payload.conversationId, payload.clientMessageId);
    activeSocket.emit('message.send', payload);
    return true;
  };

  const sendMessageAndWaitAck = async (payload: {
    conversationId: string;
    type: 'TEXT' | 'VOICE' | 'SYSTEM';
    content: string;
    clientMessageId: string;
    attachmentId?: string;
    replyToMessageId?: string;
  }): Promise<string | null> => {
    const activeSocket = connect();
    if (!activeSocket) {
      return null;
    }

    const timeoutKey = getPendingMessageKey(payload.conversationId, payload.clientMessageId);
    const ackPromise = new Promise<string>((resolve, reject) => {
      pendingAckResolvers.set(timeoutKey, { resolve, reject });
    });

    schedulePendingMessageTimeout(payload.conversationId, payload.clientMessageId);
    activeSocket.emit('message.send', payload);

    try {
      return await ackPromise;
    } catch {
      return null;
    }
  };

  const recallMessage = (messageId: string): void => {
    socket?.emit('message.recall', { messageId });
  };

  const markRead = (conversationId: string, messageId: string): void => {
    socket?.emit('message.read', { conversationId, messageId });
  };

  const syncConversation = (conversationId: string, lastSequence?: number): void => {
    socket?.emit('conversation.sync', { conversationId, lastSequence });
  };

  return {
    connect,
    disconnect,
    sendMessage,
    sendMessageAndWaitAck,
    recallMessage,
    markRead,
    syncConversation,
  };
};
