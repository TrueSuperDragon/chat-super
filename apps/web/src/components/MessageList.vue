<template>
  <section class="message-panel">
    <header class="message-panel__header">
      <div v-if="conversation" class="message-panel__summary">
        <img
            class="message-panel__header-avatar"
            :src="conversation.avatarUrl || defaultAvatar"
            alt=""
        />
        <div>
          <h3 class="message-panel__title">{{ conversation.title }}</h3>
          <p class="message-panel__subline">
            {{ conversation.type === 'GROUP' ? `群聊 · 共 ${conversation.members.length} 位成员` : '当前在线' }}
          </p>
        </div>
      </div>
      <div v-else class="message-panel__summary">
        <div>
          <h3 class="message-panel__title">请选择会话</h3>
          <p class="message-panel__subline">从左侧选择会话开始</p>
        </div>
      </div>
      <div class="message-panel__actions">
<!--        <button-->
<!--            v-if="canCreateGroupFromDirectConversation"-->
<!--            class="message-panel__action-chip"-->
<!--            type="button"-->
<!--            @click="openCreateGroupDialog"-->
<!--        >-->
<!--          加人进群-->
<!--        </button>-->
        <button class="message-panel__action-button" type="button">
          <span class="iconfont icon-17yuyin-2"></span>
        </button>
        <button class="message-panel__action-button" type="button">
          <span class="iconfont icon-shipin"></span>
        </button>
        <button class="message-panel__action-button" type="button">⋯</button>
      </div>
    </header>

    <div ref="messageListElement" class="message-list" @scroll.passive="handleMessageListScroll">
      <article
          v-for="(message, index) in messages"
          :key="message.id || message.clientMessageId"
      >
        <div v-if="shouldShowDateDivider(messages, index)" class="message-divider">
          {{ formatTime(messages[index]?.createdAt) }}
        </div>

        <div class="message-item" :class="{ 'message-item--self': message.senderId === currentUserId }">
          <img
              v-if="message.senderId !== currentUserId"
              class="message-avatar"
              :src="message.sender.avatarUrl || defaultAvatar"
              alt=""
          />
          <div class="message-item__body">
            <div class="message-item__bubble-wrap">
              <div
                  class="message-bubble"
                  :class="{ 'message-bubble--attachment': message.attachment && !message.recalledAt }"
                  @contextmenu.prevent="openContextMenu($event, message)"
              >
                <div v-if="message.replyToMessage" class="message-reply">
                  <strong>{{ message.replyToMessage.sender.displayName }}:</strong>
                  <p>{{ message.replyToMessage.content }}</p>
                </div>
                <div class="message-text">
                  <template v-if="message.recalledAt">
                    该消息已撤回
                  </template>
                  <template v-else-if="message.attachment && isImageAttachment(message)">
                    <button class="message-image" type="button" @click="openAttachmentPreview(message)">
                      <img
                          :src="message.attachment.publicUrl"
                          :alt="message.attachment.fileName"
                          @load="handleExpandableContentLoad"
                      />
                    </button>
                  </template>
                  <template v-else-if="message.attachment">
                    <div class="message-file-card">
                      <button class="message-file-card__main"  @click="openAttachmentPreview(message)">
                        <span class="message-file-card__icon">
                          <span class="iconfont" :class="getAttachmentIcon(message)"></span>
                        </span>
                        <span class="message-file-card__meta">
                          <strong :title="message.attachment.fileName">{{ message.attachment.fileName }}</strong>
                          <span>{{ getAttachmentTypeLabel(message) }} · {{ formatFileSize(message.attachment.size) }}</span>
                        </span>
                      </button>

                      <div class="message-file-card__footer">
                        <div class="message-file-card__actions">
                          <button
                              v-if="canPreviewMessageAttachment(message)"
                              class="message-file-card__action"
                              type="button"
                              @click="openAttachmentPreview(message)"
                          >
                            {{ getAttachmentPrimaryActionText(message) }}
                          </button>
                          <a
                              class="message-file-card__action message-file-card__action--ghost"
                              :href="message.attachment.publicUrl"
                              :download="message.attachment.fileName"
                              target="_blank"
                              rel="noreferrer"
                          >
                            下载
                          </a>
                        </div>
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    {{ message.content }}
                  </template>
                </div>
              </div>
            </div>
          </div>
          <img
              v-if="message.senderId === currentUserId"
              class="message-avatar"
              :src="message.sender.avatarUrl || defaultAvatar"
              alt=""
          />
        </div>
      </article>
      <div aria-hidden="true"></div>
    </div>

    <div
        v-if="contextMenuState"
        class="message-context-menu"
        :style="{
        left: `${contextMenuState.x}px`,
        top: `${contextMenuState.y}px`,
      }"
    >
      <button class="message-context-menu__item" type="button" @click="handleReply(contextMenuState.message)">
        引用
      </button>
      <button
          v-if="canOpenDirectFromMessage(contextMenuState.message)"
          class="message-context-menu__item"
          type="button"
          @click="handleOpenDirectConversation(contextMenuState.message.senderId)"
      >
        发起私聊
      </button>
      <button
          v-if="contextMenuState.message.senderId === currentUserId && !contextMenuState.message.recalledAt"
          class="message-context-menu__item"
          type="button"
          @click="handleRecall(contextMenuState.message.id)"
      >
        撤回
      </button>
    </div>

    <FilePreviewDialog :file="previewFile" @close="closeFilePreview" />

    <div
        v-if="showCreateGroupDialog"
        class="conversation-member-dialog"
        @click.self="closeCreateGroupDialog"
    >
      <section class="conversation-member-dialog__panel">
        <header class="conversation-member-dialog__header">
          <div>
            <p class="conversation-member-dialog__eyebrow">从当前私聊发起</p>
            <h3>选择要加入新群聊的联系人</h3>
          </div>
          <button
              class="conversation-member-dialog__close"
              type="button"
              aria-label="关闭加人进群弹窗"
              @click="closeCreateGroupDialog"
          >
            ×
          </button>
        </header>

        <label class="conversation-member-dialog__field">
          <span>群聊名称</span>
          <input
              v-model="groupNameInput"
              class="conversation-member-dialog__input"
              type="text"
              :placeholder="suggestedGroupName"
          />
        </label>

        <p class="conversation-member-dialog__hint">
          创建后会自动包含你和当前私聊成员 {{ conversation?.title }}。
        </p>

        <div v-if="availableContacts.length > 0" class="conversation-member-dialog__list">
          <button
              v-for="contact in availableContacts"
              :key="contact.id"
              class="conversation-member-dialog__member"
              :class="{
              'conversation-member-dialog__member--selected': selectedContactIds.includes(contact.user.id),
            }"
              type="button"
              @click="toggleSelectedContact(contact.user.id)"
          >
            <span class="conversation-member-dialog__avatar">
              {{ (contact.alias || contact.user.displayName).slice(0, 1) }}
            </span>
            <span class="conversation-member-dialog__member-main">
              <strong>{{ contact.alias || contact.user.displayName }}</strong>
              <small>@{{ contact.user.username }}</small>
            </span>
            <span class="conversation-member-dialog__check">
              {{ selectedContactIds.includes(contact.user.id) ? '已选' : '选择' }}
            </span>
          </button>
        </div>

        <p v-else class="conversation-member-dialog__empty">
          没有可继续加入的联系人了。
        </p>

        <footer class="conversation-member-dialog__footer">
          <p class="conversation-member-dialog__selection">
            {{ selectedContactIds.length > 0 ? `已选择 ${selectedContactIds.length} 位联系人` : '至少选择 1 位联系人' }}
          </p>
          <div class="conversation-member-dialog__footer-actions">
            <button class="ghost" type="button" @click="closeCreateGroupDialog">取消</button>
            <button
                class="primary conversation-member-dialog__submit"
                type="button"
                :disabled="selectedContactIds.length === 0"
                @click="handleCreateGroup"
            >
              创建群聊
            </button>
          </div>
        </footer>
      </section>
    </div>

  </section>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import FilePreviewDialog from '@/components/FilePreviewDialog.vue';
import type {Contact, Conversation, Message} from '@/types';
import {
  canPreviewAttachment,
  formatFileSize,
  getAttachmentIconClass,
  getAttachmentPrimaryAction,
  getAttachmentTypeLabel as getAttachmentTypeText,
  type PreviewableFile,
} from '@/utils/attachment';
import {formatTime} from "@/utils/utils";

const defaultAvatar =
    'https://dummyimage.com/80x80/e5e7eb/6b7280&text=IM';

const props = defineProps<{
  conversation: Conversation | null;
  messages: Message[];
  currentUserId: string;
  hasMore: boolean;
  loadingMore: boolean;
  forceScrollToken: number;
  contacts: Contact[];
}>();

const emit = defineEmits<{
  reply: [message: Message];
  recall: [messageId: string];
  'load-more': [];
  'create-group': [payload: { memberIds: string[]; name: string }];
  'open-direct': [userId: string];
}>();

const contextMenuState = ref<{
  message: Message;
  x: number;
  y: number;
} | null>(null);
const previewFile = ref<PreviewableFile | null>(null);
const messageListElement = ref<HTMLDivElement | null>(null);
const showCreateGroupDialog = ref<boolean>(false);
const selectedContactIds = ref<string[]>([]);
const groupNameInput = ref<string>('');
const loadMoreTriggered = ref(false);
const stickToBottomOnExpandableContentLoad = ref(true);
let scrollAlignmentTaskId = 0;

const AUTO_SCROLL_THRESHOLD = 72;
const LOAD_MORE_SCROLL_THRESHOLD = 48;

const availableContacts = computed<Contact[]>(() => {
  const currentConversation = props.conversation;
  if (!currentConversation || currentConversation.type !== 'DIRECT') {
    return [];
  }

  const existingMemberIds = new Set(currentConversation.members.map((member) => member.id));
  return props.contacts.filter((contact) => !existingMemberIds.has(contact.user.id) && contact.user.id !== props.currentUserId);
});

const selectedContacts = computed<Contact[]>(() =>
    availableContacts.value.filter((contact) => selectedContactIds.value.includes(contact.user.id)),
);

const canCreateGroupFromDirectConversation = computed<boolean>(() => {
  return Boolean(props.conversation?.type === 'DIRECT' && availableContacts.value.length > 0);
});

const suggestedGroupName = computed<string>(() => {
  const currentConversation = props.conversation;
  if (!currentConversation) {
    return '新的群聊';
  }

  const existingParticipantNames = currentConversation.members
      .filter((member) => member.id !== props.currentUserId)
      .map((member) => member.displayName || member.username);
  const selectedParticipantNames = selectedContacts.value.map(
      (contact) => contact.alias || contact.user.displayName || contact.user.username,
  );
  const dedupedNames = Array.from(new Set([...existingParticipantNames, ...selectedParticipantNames]));

  if (dedupedNames.length === 0) {
    return '新的群聊';
  }

  return `${dedupedNames.join('、')}的小组`;
});

const getMessageKey = (message?: Message): string | null => {
  if (!message) {
    return null;
  }

  return message.id || message.clientMessageId;
};

const isNearBottom = (element: HTMLDivElement): boolean => {
  const distanceToBottom = element.scrollHeight - element.clientHeight - element.scrollTop;
  return distanceToBottom <= AUTO_SCROLL_THRESHOLD;
};

const scrollToLatestMessage = (): void => {
  const currentListElement = messageListElement.value;
  if (!currentListElement) {
    return;
  }

  currentListElement.scrollTop = currentListElement.scrollHeight;
};

const waitForLayoutFrame = async (): Promise<void> => {
  await nextTick();
  await new Promise<void>((resolve) => {
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0);
      return;
    }

    window.requestAnimationFrame(() => resolve());
  });
};

const alignToLatestMessage = async (maxAttempts = 3): Promise<void> => {
  const taskId = ++scrollAlignmentTaskId;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    await waitForLayoutFrame();

    if (taskId !== scrollAlignmentTaskId) {
      return;
    }

    const currentListElement = messageListElement.value;
    if (!currentListElement) {
      return;
    }

    scrollToLatestMessage();

    if (isNearBottom(currentListElement)) {
      return;
    }
  }
};

const handleMessageListScroll = (): void => {
  const currentListElement = messageListElement.value;
  if (!currentListElement) {
    return;
  }

  stickToBottomOnExpandableContentLoad.value = isNearBottom(currentListElement);

  if (!props.hasMore || props.loadingMore || loadMoreTriggered.value) {
    return;
  }

  if (currentListElement.scrollTop > LOAD_MORE_SCROLL_THRESHOLD) {
    return;
  }

  loadMoreTriggered.value = true;
  emit('load-more');
};

const handleExpandableContentLoad = (): void => {
  if (!messageListElement.value || !stickToBottomOnExpandableContentLoad.value) {
    return;
  }

  void alignToLatestMessage(2);
};
//
// const formatDivider = (time?: string): string => {
//   if (!time) {
//     return '';
//   }
//   const date = new Date(time);
//   const now = new Date();
//   const isToday = date.toDateString() === now.toDateString();
//   const yesterday = now.getDay() - date.getDay() === 1;
//   if (isToday) {
//     return date.toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
//   } else if (yesterday) {
//     return '昨天' + date.toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
//   }
//   return date.toLocaleDateString('zh-CN', {month: '2-digit', day: '2-digit'});
// };

const isImageAttachment = (message: Message): boolean => {
  return Boolean(message.attachment?.mimeType.startsWith('image/'));
};

const getAttachmentIcon = (message: Message): string => {
  if (!message.attachment) {
    return 'icon-file';
  }

  return getAttachmentIconClass(message.attachment.mimeType, message.attachment.fileName);
};

const getAttachmentTypeLabel = (message: Message): string => {
  if (!message.attachment) {
    return '文件';
  }

  return getAttachmentTypeText(message.attachment.mimeType, message.attachment.fileName);
};

const canPreviewMessageAttachment = (message: Message): boolean => {
  if (!message.attachment) {
    return false;
  }

  return canPreviewAttachment(message.attachment.mimeType, message.attachment.fileName);
};

const getAttachmentPrimaryActionText = (message: Message): string => {
  if (!message.attachment) {
    return '下载';
  }

  return getAttachmentPrimaryAction(message.attachment.mimeType, message.attachment.fileName);
};

const shouldShowDateDivider = (messages: Message[], index: number): boolean => {
  if (index === 0) {
    return true;
  }

  const previous = messages[index - 1];
  const current = messages[index];
  if (!previous || !current) {
    return false;
  }

  const previousDate = new Date(previous.createdAt);
  const currentDate = new Date(current.createdAt);

  return previousDate.getHours() !== currentDate.getHours() || previousDate.getDate() !== currentDate.getDate();
};

const closeContextMenu = (): void => {
  contextMenuState.value = null;
};

const closeFilePreview = (): void => {
  previewFile.value = null;
};

const closeCreateGroupDialog = (): void => {
  showCreateGroupDialog.value = false;
  selectedContactIds.value = [];
  groupNameInput.value = '';
};

const handleWindowKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') {
    closeContextMenu();
    closeFilePreview();
    closeCreateGroupDialog();
  }
};

const openContextMenu = (event: MouseEvent, message: Message): void => {
  const menuWidth = 144;
  const menuItems = [
    true,
    canOpenDirectFromMessage(message),
    message.senderId === props.currentUserId && !message.recalledAt,
  ].filter(Boolean).length;
  const menuHeight = menuItems * 40 + 8;
  const nextX = Math.min(event.clientX, window.innerWidth - menuWidth);
  const nextY = Math.min(event.clientY, window.innerHeight - menuHeight);

  contextMenuState.value = {
    message,
    x: nextX,
    y: nextY,
  };
};

const openAttachmentPreview = (message: Message): void => {
  if (!message.attachment) {
    return;
  }

  previewFile.value = {
    url: message.attachment.publicUrl,
    name: message.attachment.fileName,
    mimeType: message.attachment.mimeType,
    size: message.attachment.size,
  };
};

const openCreateGroupDialog = (): void => {
  if (!canCreateGroupFromDirectConversation.value || !props.conversation) {
    return;
  }

  showCreateGroupDialog.value = true;
  groupNameInput.value = `${props.conversation.title}的小组`;
  closeContextMenu();
};

const toggleSelectedContact = (userId: string): void => {
  selectedContactIds.value = selectedContactIds.value.includes(userId)
      ? selectedContactIds.value.filter((item) => item !== userId)
      : [...selectedContactIds.value, userId];
};

const canOpenDirectFromMessage = (message: Message): boolean => {
  return props.conversation?.type === 'GROUP' && message.senderId !== props.currentUserId;
};

const handleReply = (message: Message): void => {
  emit('reply', message);
  closeContextMenu();
};

const handleRecall = (messageId: string): void => {
  emit('recall', messageId);
  closeContextMenu();
};

const handleCreateGroup = (): void => {
  if (selectedContactIds.value.length === 0) {
    return;
  }

  emit('create-group', {
    memberIds: selectedContactIds.value,
    name: groupNameInput.value.trim() || suggestedGroupName.value,
  });
  closeCreateGroupDialog();
};

const handleOpenDirectConversation = (userId: string): void => {
  emit('open-direct', userId);
  closeContextMenu();
};

watch(
    () => ({
      conversationId: props.conversation?.id ?? null,
      firstMessageKey: getMessageKey(props.messages[0]),
      lastMessageKey: getMessageKey(props.messages.at(-1)),
      length: props.messages.length,
    }),
    async (nextState, previousState) => {
      const currentListElement = messageListElement.value;
      const previousScrollHeight = currentListElement?.scrollHeight ?? 0;
      const previousScrollTop = currentListElement?.scrollTop ?? 0;
      const shouldStickToBottom = currentListElement ? isNearBottom(currentListElement) : true;
      stickToBottomOnExpandableContentLoad.value = shouldStickToBottom;

      const nextListElement = messageListElement.value;
      if (!nextListElement) {
        return;
      }

      if (!previousState || nextState.conversationId !== previousState.conversationId) {
        closeFilePreview();
        void alignToLatestMessage();
        return;
      }

      const isPrependingHistory =
          nextState.length > previousState.length &&
          nextState.firstMessageKey !== previousState.firstMessageKey &&
          nextState.lastMessageKey === previousState.lastMessageKey;

      if (isPrependingHistory) {
        nextListElement.scrollTop = previousScrollTop + (nextListElement.scrollHeight - previousScrollHeight);
        return;
      }

      const latestMessageChanged = nextState.lastMessageKey !== previousState.lastMessageKey;
      const contentExpanded = nextListElement.scrollHeight > previousScrollHeight;

      if (shouldStickToBottom && (latestMessageChanged || contentExpanded)) {
        void alignToLatestMessage();
      }
    },
    {immediate: true, flush: 'post'},
);

watch(
    () => props.conversation?.id ?? null,
    () => {
      loadMoreTriggered.value = false;
      closeCreateGroupDialog();
      closeContextMenu();
      closeFilePreview();
    },
);

watch(
    () => props.loadingMore,
    (loadingMore) => {
      if (!loadingMore) {
        loadMoreTriggered.value = false;
      }
    },
    {immediate: true},
);

watch(
    () => props.forceScrollToken,
    (forceScrollToken) => {
      if (!forceScrollToken || !props.conversation) {
        return;
      }

      stickToBottomOnExpandableContentLoad.value = true;
      void alignToLatestMessage(4);
    },
);

onMounted(() => {
  window.addEventListener('click', closeContextMenu);
  window.addEventListener('keydown', handleWindowKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', closeContextMenu);
  window.removeEventListener('keydown', handleWindowKeydown);
});
</script>
