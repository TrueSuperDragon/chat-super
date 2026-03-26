<template>
  <aside class="sidebar" :class="{ 'sidebar--inactive': !interactive }">
    <div class="sidebar__header">
      <div>
        <h2 class="sidebar__title">消息</h2>
      </div>
<!--      <div class="sidebar__header-actions">-->
<!--        <button class="sidebar__icon-button" aria-label="筛选">-->
<!--          <span class="iconfont icon-setting"></span>-->
<!--        </button>-->
<!--        <button class="sidebar__icon-button" aria-label="新建">-->
<!--          +-->
<!--        </button>-->
<!--      </div>-->
    </div>
    <div class="sidebar__search-row">
      <div class="sidebar__search">
        <input v-model="keyword" class="sidebar__search-input" placeholder="搜索聊天..."/>
      </div>
    </div>
    <!--    <span class="sidebar__connection" :class="{ 'sidebar__connection&#45;&#45;active': isConnected && !reconnecting }">-->
    <!--        {{ reconnecting ? '重连中' : isConnected ? '在线' : '离线' }}-->
    <!--    </span>-->
    <div class="sidebar__list">
      <template v-if="directConversations.length > 0">
        <p class="sidebar__section-label">私聊</p>
        <div
            v-for="conversation in directConversations"
            :key="conversation.id"
            class="conversation-item"
            :class="{
              'conversation-item--active': conversation.id === activeConversationId,
              'conversation-item--disabled': !interactive,
            }"
            @click="handleSelect(conversation)"
        >
          <div class="conversation-item__avatar-wrap">
            <img v-if="conversation.avatarUrl" :src="conversation.avatarUrl" class="conversation-item__avatar" alt=""/>
            <span v-else class="conversation-item__avatar">{{ conversation.title.slice(0, 1) }}</span>
            <span class="conversation-item__online-dot"
                  :class="[isConversationOnline(conversation) ? '' : 'deactivate']"></span>
          </div>
          <div class="conversation-item__content">
            <div class="conversation-item__title">
              <div class="conversation-item__identity">
                <div class="conversation-item__name-group" style="width: 130px;">
                  <strong
                      style="overflow: hidden;text-overflow: ellipsis;white-space: nowrap;display: block">{{
                      conversation.title
                    }}</strong>
                  <!--                  <span style="font-size: 12px">{{ isConversationOnline(conversation) ? '' : '(离线)' }}</span>-->
                </div>
              </div>
            </div>
            <div class="conversation-item__preview-row">
              <p class="conversation-item__meta" style="font-size: 14px;">
                {{ formatPreview(conversation) }}
              </p>
            </div>
          </div>
          <div class="conversation-item__meta-right">
            <p class="conversation-item__time">
              {{ formatTime(conversation.latestMessage?.createdAt) }}
            </p>
          </div>
        </div>
      </template>

      <template v-if="groupConversations.length > 0">
        <p class="sidebar__section-label sidebar__section-label--spaced">频道</p>
        <div
            v-for="conversation in groupConversations"
            :key="conversation.id"
            class="conversation-item"
            :class="{
              'conversation-item--active': conversation.id === activeConversationId,
              'conversation-item--disabled': !interactive,
            }"
            @click="handleSelect(conversation)"
        >
          <div class="conversation-item__avatar-wrap">
            <img v-if="conversation.avatarUrl" :src="conversation.avatarUrl" class="conversation-item__avatar" alt=""/>
            <span v-else class="conversation-item__avatar">{{ conversation.title.slice(0, 1) }}</span>
          </div>
          <div class="conversation-item__content">
            <div class="conversation-item__title">
              <div class="conversation-item__identity">
                <div class="conversation-item__name-group">
                  <strong>{{ conversation.title }}</strong>
                </div>
              </div>
            </div>
            <div class="conversation-item__preview-row">
              <p class="conversation-item__meta">
                {{ formatPreview(conversation) }}
              </p>
            </div>
          </div>
          <div class="conversation-item__meta-right">
            <p class="conversation-item__time">
              {{ formatTime(conversation.latestMessage?.createdAt) }}
            </p>
          </div>
        </div>
      </template>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {storeToRefs} from 'pinia';
import type {Conversation} from '@/types';
import {formatTime} from "@/utils/utils";
import {useSocketStore} from '@/stores/socket';

const props = defineProps<{
  conversations: Conversation[];
  activeConversation: Conversation | null;
  currentUserId: string;
  isConnected: boolean;
  reconnecting: boolean;
  interactive: boolean;
}>();

const emit = defineEmits<{
  select: [conversation: Conversation];
}>();

const keyword = ref('');
const activeFilter = ref<'all' | 'unread'>('all');
const socketStore = useSocketStore();
const {onlineUserIds} = storeToRefs(socketStore);

const filteredConversations = computed(() => {
  const normalizedKeyword = keyword.value.trim().toLowerCase();

  return props.conversations.filter((conversation) => {
    const matchesKeyword =
        normalizedKeyword.length === 0 ||
        conversation.title.toLowerCase().includes(normalizedKeyword) ||
        conversation.latestMessage?.content.toLowerCase().includes(normalizedKeyword);

    const matchesFilter = activeFilter.value === 'all' || conversation.unreadCount > 0;

    return matchesKeyword && matchesFilter;
  });
});

const directConversations = computed(() =>
    filteredConversations.value.filter((conversation) => conversation.type === 'DIRECT'),
);

const groupConversations = computed(() =>
    filteredConversations.value.filter((conversation) => conversation.type === 'GROUP'),
);

const activeConversationId = computed(() => props.activeConversation?.id ?? '');

const getPeerUserId = (conversation: Conversation): string | null => {
  if (conversation.type !== 'DIRECT') {
    return null;
  }

  return conversation.members.find((member) => member.id !== props.currentUserId)?.id ?? null;
};

const isConversationOnline = (conversation: Conversation): boolean => {
  const peerUserId = getPeerUserId(conversation);
  if (!peerUserId) {
    return false;
  }

  return onlineUserIds.value.includes(peerUserId);
};

const handleSelect = (conversation: Conversation): void => {
  if (!props.interactive) {
    return;
  }

  emit('select', conversation);
};


const formatPreview = (conversation: Conversation): string => {
  if (!conversation.latestMessage) {
    return '还没有消息';
  }

  if (conversation.latestMessage.recalledAt) {
    return conversation.type === 'GROUP' ? `${conversation.latestMessage.sender.displayName}: 该消息已撤回` : '该消息已撤回';
  }

  const prefix = conversation.type === 'GROUP' ? `${conversation.latestMessage.sender.displayName}: ` : '';
  return `${prefix}${conversation.latestMessage.content}`;
};
</script>
