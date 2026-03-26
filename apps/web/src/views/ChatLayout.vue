<template>
  <main class="shell">
    <section class="left-column">
      <aside class="app-rail">
        <!--        <div class="app-rail__brand">CR</div>-->
        <div class="app-rail__item app-rail__item--avatar">
          <img
              v-if="authStore.user?.avatarUrl"
              :src="authStore.user.avatarUrl"
              :alt="`${authStore.user.displayName} 的头像`"
          />
          <span v-else>{{ authStore.user?.displayName?.slice(0, 1) }}</span>
        </div>
        <button
            class="app-rail__item"
            :class="{ 'app-rail__item--active': activeTab === 'chat' }"
            type="button"
            @click="handleTabChange('chat')"
        >
          <span class="iconfont icon-message " :class="{'active':activeTab === 'chat' }"></span>
        </button>
        <button
            class="app-rail__item"
            :class="{ 'app-rail__item--active': activeTab === 'contacts' }"
            @click="handleTabChange('contacts')"
        >
          <span class="iconfont icon-Contacts_Fill" :class="{'active':activeTab === 'contacts' }"></span>
        </button>
        <div class="app-rail__spacer"></div>
        <button
            class="app-rail__item"
            :class="{ 'app-rail__item--active': activeTab === 'settings' }"
            @click="handleTabChange('settings')"
        >
          <span class="iconfont icon-setting " :class="{'active':activeTab === 'settings' }"></span>
        </button>
      </aside>

      <ConversationSidebar
          v-if="activeTab !== 'contacts'"
          :conversations="conversationsStore.items"
          :active-conversation="conversationsStore.activeConversation"
          :current-user-id="authStore.user?.id ?? ''"
          :is-connected="socketStore.isConnected"
          :reconnecting="socketStore.reconnecting"
          :interactive="activeTab === 'chat'"
          @select="handleConversationSidebarSelect"
      />
      <ContactsSidebar
          v-else
          :contacts="contactsStore.items"
          :selected-contact-id="selectedContactId"
          @select="handleSelectContact"
      />
    </section>

    <section class="workspace" :class="{ 'workspace--chat': activeTab === 'chat' }">
      <!--      <nav v-if="activeTab !== 'chat'" class="workspace__nav">-->
      <!--        <div class="workspace__nav-group">-->
      <!--          <button class="ghost" :class="{ 'ghost&#45;&#45;active': activeTab === 'contacts' }" @click="activeTab = 'contacts'">-->
      <!--            通讯录-->
      <!--          </button>-->
      <!--          <button class="ghost" :class="{ 'ghost&#45;&#45;active': activeTab === 'settings' }" @click="activeTab = 'settings'">-->
      <!--            设置-->
      <!--          </button>-->
      <!--        </div>-->
      <!--        <div class="workspace__identity">-->
      <!--          <span class="workspace__identity-mark">{{ authStore.user?.displayName?.slice(0, 1) }}</span>-->
      <!--          <div>-->
      <!--            <strong>{{ authStore.user?.displayName }}</strong>-->
      <!--            <p>@{{ authStore.user?.username }}</p>-->
      <!--          </div>-->
      <!--        </div>-->
      <!--      </nav>-->

      <template v-if="activeTab === 'chat'">
        <div class="chat-shell">
          <section class="chat-column">
            <MessageList
                :conversation="conversationsStore.activeConversation"
                :messages="currentMessages"
                :current-user-id="authStore.user?.id ?? ''"
                :has-more="activeConversationHasMore"
                :loading-more="messagesStore.loading"
                :force-scroll-token="messageListScrollToken"
                :contacts="contactsStore.items"
                @reply="uiStore.setReplyingMessage"
                @recall="handleRecallMessage"
                @load-more="loadMoreMessages"
                @create-group="handleCreateGroupFromConversation"
                @open-direct="openDirectConversation"
            />
            <MessageComposer
                :replying-message="uiStore.replyingMessage"
                @send="handleSendMessage"
                @clear-reply="uiStore.setReplyingMessage(null)"
            />
          </section>
          <aside class="detail-panel">
            <header class="detail-panel__header">
              <h2>个人中心</h2>
              <button class="detail-panel__logout" type="button" @click="handleLogout">
                <span class="iconfont icon-off"></span>
              </button>
            </header>
            <div class="detail-panel__body">
              <section class="detail-panel__profile">
                <div class="detail-panel__avatar">
                  <img
                      v-if="authStore.user?.avatarUrl"
                      :src="authStore.user.avatarUrl"
                      :alt="`${authStore.user.displayName} 的头像`"
                  />
                  <span v-else>{{ authStore.user?.displayName?.slice(0, 1) }}</span>
                </div>
                <!--                <h4 style="line-height: 1;text-align: center;margin: 5px 0 0;">昵称：{{-->
                <!--                    authStore.user?.displayName-->
                <!--                  }}</h4>-->
                <h4 class="detail-panel__account">
                  {{ authStore.user?.loginId || authStore.user?.username }}</h4>
                <span class="detail-panel__presence">
                  <span
                      class="detail-panel__presence-dot"
                      :class="detailPresenceClass"
                  ></span>
                  {{ detailPresenceText }}
                </span>
              </section>

              <!--              <div class="detail-panel__divider"></div>-->

              <!--              <section class="detail-panel__section">-->
              <!--                <h4>简介</h4>-->
              <!--                <div class="detail-panel__box">-->
              <!--                  🌵-->
              <!--                </div>-->
              <!--              </section>-->

              <div class="detail-panel__divider"></div>

              <section class="detail-panel__section">
                <h4>系统设置</h4>
                <div class="detail-panel__settings">
                  <div class="detail-panel__setting">
                    <div class="detail-panel__setting-main">
                      <span class="iconfont icon-message detail-panel__setting-icon"></span>
                      <span>消息通知</span>
                    </div>
                    <button
                        class="detail-panel__toggle"
                        :class="{ 'detail-panel__toggle--on': preferences.notificationsEnabled }"
                        type="button"
                        :aria-pressed="preferences.notificationsEnabled"
                        @click="toggleNotifications"
                    ></button>
                  </div>
                  <div class="detail-panel__setting">
                    <div class="detail-panel__setting-main">
                      <span class="detail-panel__setting-icon iconfont icon-dark"></span>
                      <span>深色模式</span>
                    </div>
                    <button
                        class="detail-panel__toggle"
                        :class="{ 'detail-panel__toggle--on': isDarkTheme }"
                        type="button"
                        :aria-pressed="isDarkTheme"
                        @click="toggleDarkTheme"
                    ></button>
                  </div>
                </div>
              </section>

              <div class="detail-panel__divider"></div>

              <section class="detail-panel__section">
                <div class="detail-panel__section-row">
                  <h4>一键换肤</h4>
                </div>
                <div class="detail-panel__themes">
                  <button
                      v-for="theme in themeOptions"
                      :key="theme.id"
                      class="detail-panel__theme-card"
                      :class="{ 'detail-panel__theme-card--active': preferences.theme === theme.id }"
                      type="button"
                      @click="setTheme(theme.id)"
                  >
                    <span class="detail-panel__theme-preview">
                      <span
                          v-for="color in theme.preview"
                          :key="color"
                          class="detail-panel__theme-chip"
                          :style="{ background: color }"
                      ></span>
                    </span>
                    <strong>{{ theme.name }}</strong>
                    <small>{{ theme.description }}</small>
                  </button>
                </div>
              </section>
            </div>
          </aside>
        </div>
      </template>

      <template v-else-if="activeTab === 'contacts'">
        <section class="contacts-workspace">
          <aside class="detail-panel detail-panel--standalone">
            <div v-if="selectedContact" class="contact-profile">
              <section class="contact-profile__hero">
                <div class="contact-profile__hero-main">
                  <div class="contact-profile__avatar">
                    <img
                        v-if="selectedContact.user.avatarUrl"
                        :src="selectedContact.user.avatarUrl"
                        :alt="`${selectedContactName} 的头像`"
                    />
                    <span v-else>{{ selectedContactName.slice(0, 1) }}</span>
                  </div>
                  <div class="contact-profile__identity">
                    <div class="contact-profile__name-row">
                      <h3 style="font-size: 18px;font-weight: 600">{{ selectedContactName }}</h3>
                    </div>
                    <p
                        v-for="row in selectedContactMetaRows"
                        :key="row.label"
                        class="contact-profile__meta-row"
                    >
                      <span class="contact-profile__meta-label">{{ row.label }}：</span>
                      <span>{{ row.value }}</span>
                    </p>
                  </div>
                </div>
                <button class="contact-profile__more" type="button" aria-label="更多操作">
                  ···
                </button>
              </section>

              <section class="contact-profile__section">
                <span class="contact-profile__section-label">备注</span>
                <div class="contact-profile__section-content contact-profile__section-content--editable">
                  <template v-if="isEditingAlias">
                    <input
                        v-model="aliasDraft"
                        class="contact-profile__alias-input"
                        type="text"
                        maxlength="24"
                        placeholder="输入备注名"
                        @keydown.enter.prevent="saveSelectedContactAlias"
                        @keydown.esc.prevent="cancelAliasEdit"
                    />
                    <div class="contact-profile__inline-actions">
                      <button class="contact-profile__text-button" type="button" :disabled="savingAlias"
                              @click="cancelAliasEdit">
                        取消
                      </button>
                      <button class="contact-profile__text-button contact-profile__text-button--primary" type="button"
                              :disabled="savingAlias" @click="saveSelectedContactAlias">
                        {{ savingAlias ? '保存中...' : '保存' }}
                      </button>
                    </div>
                  </template>
                  <template v-else>
                    <strong class="contact-profile__note">{{ selectedContactName }}</strong>
                    <button class="contact-profile__text-button" type="button" @click="startAliasEdit">
                      编辑
                    </button>
                  </template>
                </div>
              </section>

              <!--              <section class="contact-profile__section">-->
              <!--                <span class="contact-profile__section-label">朋友圈</span>-->
              <!--                <div class="contact-profile__section-content">-->
              <!--                  <div class="contact-profile__moments">-->
              <!--                    <span-->
              <!--                        v-for="(background, index) in selectedContactMoments"-->
              <!--                        :key="`${selectedContact.id}-moment-${index}`"-->
              <!--                        class="contact-profile__moment-thumb"-->
              <!--                        :style="{ background }"-->
              <!--                    ></span>-->
              <!--                  </div>-->
              <!--                </div>-->
              <!--              </section>-->

              <!--              <section class="contact-profile__section">-->
              <!--                <span class="contact-profile__section-label">视频号</span>-->
              <!--                <div class="contact-profile__section-content contact-profile__section-content&#45;&#45;stacked">-->
              <!--                  <strong class="contact-profile__channel-name">{{ selectedContactVideoHandle }}</strong>-->
              <!--                  <div class="contact-profile__videos">-->
              <!--                    <span-->
              <!--                        v-for="video in selectedContactVideos"-->
              <!--                        :key="video.id"-->
              <!--                        class="contact-profile__video-card"-->
              <!--                        :style="{ background: video.background }"-->
              <!--                    >-->
              <!--                      <span class="contact-profile__video-icon">{{ video.icon }}</span>-->
              <!--                    </span>-->
              <!--                  </div>-->
              <!--                </div>-->
              <!--              </section>-->

              <section class="contact-profile__section">
                <span class="contact-profile__section-label">个性签名</span>
                <div class="contact-profile__section-content">
                  <p class="contact-profile__signature">{{ selectedContactSignature }}</p>
                </div>
              </section>

              <section class="contact-profile__section contact-profile__section--compact">
                <span class="contact-profile__section-label">来源</span>
                <div class="contact-profile__section-content">
                  <span class="contact-profile__source">{{ selectedContactSource }}</span>
                </div>
              </section>

              <footer class="contact-profile__actions">
                <button class="contact-profile__action"
                        @click="openDirectConversation(selectedContact.user.id)">
                  <span class="contact-profile__action-icon iconfont icon-message"></span>
                  <span>发消息</span>
                </button>
<!--                <button class="contact-profile__action">-->
<!--                  <span class="contact-profile__action-icon iconfont icon-17yuyin-2"></span>-->
<!--                  <span>语音聊天</span>-->
<!--                </button>-->
<!--                <button class="contact-profile__action">-->
<!--                  <span class="contact-profile__action-icon iconfont icon-shipin"></span>-->
<!--                  <span>视频聊天</span>-->
<!--                </button>-->
              </footer>
            </div>
            <div v-else class="detail-panel__body detail-panel__body--empty">
              <div class="detail-panel__empty-copy">
                <p class="eyebrow">联系人</p>
                <h2>从左侧选择联系人</h2>
                <p class="muted">切换联系人只会更新资料面板，不会重新拉取会话。</p>
              </div>
            </div>
          </aside>
        </section>
      </template>

      <SettingsView v-else/>
    </section>
  </main>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {useRouter} from 'vue-router';
import {apiClient} from '@/lib/api';
import {useSocketConnection} from '@/composables/useSocketConnection';
import ContactsSidebar from '@/components/ContactsSidebar.vue';
import ConversationSidebar from '@/components/ConversationSidebar.vue';
import MessageComposer from '@/components/MessageComposer.vue';
import MessageList from '@/components/MessageList.vue';
import SettingsView from '@/views/SettingsView.vue';
import {useAuthStore} from '@/stores/auth';
import {useContactsStore} from '@/stores/contacts';
import {useConversationsStore} from '@/stores/conversations';
import {useMessagesStore} from '@/stores/messages';
import {useSocketStore} from '@/stores/socket';
import {useUiStore} from '@/stores/ui';
import type {Attachment, Contact, Conversation, Message} from '@/types';

type ThemeId = 'stone' | 'ocean' | 'aurora' | 'graphite';

interface PreferenceState {
  notificationsEnabled: boolean;
  theme: ThemeId;
}

const PREFERENCES_KEY = 'chat-im-preferences';
const DEFAULT_THEME: ThemeId = 'stone';
const DARK_THEME: ThemeId = 'graphite';

const themeOptions: Array<{
  id: ThemeId;
  name: string;
  description: string;
  preview: string[];
}> = [
  {
    id: 'stone',
    name: '原石',
    description: '克制中性，适合日常沟通',
    preview: ['#f5f5f4', '#ffffff', '#18181b'],
  },
  {
    id: 'ocean',
    name: '海岸',
    description: '冷静蓝绿，信息层级更清晰',
    preview: ['#eff6ff', '#dbeafe', '#0f766e'],
  },
  {
    id: 'aurora',
    name: '极光',
    description: '暖色渐层，界面更有氛围',
    preview: ['#fff7ed', '#fde68a', '#c2410c'],
  },
  {
    id: 'graphite',
    name: '石墨',
    description: '深色界面，适合夜间使用',
    preview: ['#09090b', '#18181b', '#38bdf8'],
  },
];

const CONTACT_SIGNATURES = [
  'be water my friend',
  '把普通日子过得有声有色',
  '保持联系，随时开聊',
  '慢一点，也没关系',
];

const getSeedNumber = (value: string): number => {
  return Array.from(value).reduce((total, character) => {
    return (total * 31 + character.charCodeAt(0)) % 360;
  }, 17);
};

const buildPreviewBackgrounds = (seed: string, count: number): string[] => {
  const baseHue = getSeedNumber(seed);

  return Array.from({length: count}, (_, index) => {
    const primaryHue = (baseHue + index * 31) % 360;
    const secondaryHue = (primaryHue + 42) % 360;
    return `linear-gradient(135deg, hsl(${primaryHue} 76% 68%), hsl(${secondaryHue} 78% 54%))`;
  });
};

const isThemeId = (value: unknown): value is ThemeId =>
    typeof value === 'string' && themeOptions.some((theme) => theme.id === value);

const loadPreferences = (): PreferenceState => {
  const fallback: PreferenceState = {
    notificationsEnabled: true,
    theme: DEFAULT_THEME,
  };

  const rawValue = localStorage.getItem(PREFERENCES_KEY);
  if (!rawValue) {
    return fallback;
  }

  try {
    const parsedValue = JSON.parse(rawValue) as Partial<PreferenceState>;
    return {
      notificationsEnabled: parsedValue.notificationsEnabled ?? fallback.notificationsEnabled,
      theme: isThemeId(parsedValue.theme) ? parsedValue.theme : fallback.theme,
    };
  } catch {
    return fallback;
  }
};

const authStore = useAuthStore();
const contactsStore = useContactsStore();
const conversationsStore = useConversationsStore();
const messagesStore = useMessagesStore();
const socketStore = useSocketStore();
const uiStore = useUiStore();
const router = useRouter();

const activeTab = ref<'chat' | 'contacts' | 'settings'>('chat');
const selectedContactId = ref<string>('');
const messageListScrollToken = ref(0);
const isEditingAlias = ref(false);
const aliasDraft = ref('');
const savingAlias = ref(false);
const {
  connect,
  disconnect,
  sendMessage,
  sendMessageAndWaitAck,
  recallMessage,
  markRead,
  syncConversation
} = useSocketConnection();
const preferences = ref<PreferenceState>(loadPreferences());

const detailPresenceText = computed(() => {
  if (socketStore.reconnecting) {
    return '重连中';
  }
  return socketStore.isConnected ? '当前在线' : '当前离线';
});

const detailPresenceClass = computed(() => {
  if (socketStore.reconnecting) {
    return 'detail-panel__presence-dot--reconnecting';
  }
  return socketStore.isConnected
      ? 'detail-panel__presence-dot--online'
      : 'detail-panel__presence-dot--offline';
});

const isDarkTheme = computed(() => preferences.value.theme === DARK_THEME);

const currentConversationId = computed<string>(() => conversationsStore.activeConversation?.id ?? '');

const currentMessages = computed<Message[]>(() => {
  if (!currentConversationId.value) {
    return [];
  }
  return messagesStore.getMessages(currentConversationId.value);
});

const activeConversationHasMore = computed<boolean>(() => {
  if (!currentConversationId.value) {
    return false;
  }

  return messagesStore.hasMore(currentConversationId.value);
});

const selectedContact = computed<Contact | null>(() => {
  return contactsStore.items.find((contact) => contact.id === selectedContactId.value) ?? null;
});

const selectedContactName = computed<string>(() => {
  if (!selectedContact.value) {
    return '';
  }

  return selectedContact.value.alias || selectedContact.value.user.displayName;
});

const selectedContactMetaRows = computed<Array<{ label: string; value: string }>>(() => {
  if (!selectedContact.value) {
    return [];
  }

  return [
    {label: '账号', value: selectedContact.value.user.username},
    // {label: '添加时间', value: formatContactJoinTime(selectedContact.value.user.joinTime)},
  ];
});

const selectedContactMoments = computed<string[]>(() => {
  if (!selectedContact.value) {
    return [];
  }

  return buildPreviewBackgrounds(`${selectedContact.value.id}-moments`, 6);
});

const selectedContactVideos = computed<Array<{ id: string; background: string; icon: string }>>(() => {
  if (!selectedContact.value) {
    return [];
  }

  return buildPreviewBackgrounds(`${selectedContact.value.user.username}-videos`, 4).map((background, index) => ({
    id: `${selectedContact.value?.id}-video-${index}`,
    background,
    icon: index === 3 ? '♪' : '▶',
  }));
});

const selectedContactVideoHandle = computed<string>(() => {
  if (!selectedContact.value) {
    return '';
  }

  return `${selectedContact.value.user.username}频道`;
});

const selectedContactSignature = computed<string | undefined>(() => {
  if (!selectedContact.value) {
    return '';
  }
  const persistedSlogan = selectedContact.value.user.slogan?.trim();
  if (persistedSlogan) {
    return persistedSlogan;
  }

  const signatureIndex = getSeedNumber(selectedContact.value.user.username) % CONTACT_SIGNATURES.length;
  return CONTACT_SIGNATURES[signatureIndex];
});

const selectedContactSource = computed<string>(() => {
  if (!selectedContact.value) {
    return '';
  }

  return `通过聊天添加 · ${formatContactJoinTime(selectedContact.value.user.joinTime)}`;
});

const findContactIdByUserId = (userId?: string): string => {
  if (!userId) {
    return '';
  }

  return contactsStore.items.find((contact) => contact.user.id === userId)?.id ?? '';
};

const getDirectConversationContactId = (conversation: Conversation | null): string => {
  if (!conversation || conversation.type !== 'DIRECT') {
    return '';
  }

  const currentUserId = authStore.user?.id;
  const peerUserId = conversation.members.find((member) => member.id !== currentUserId)?.id;
  return findContactIdByUserId(peerUserId);
};

const syncSelectedContactWithConversation = (conversation: Conversation | null): void => {
  const nextContactId = getDirectConversationContactId(conversation);
  if (nextContactId) {
    selectedContactId.value = nextContactId;
  }
};

const getLatestIncomingMessage = (messages: Message[], currentUserId: string): Message | null => {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message && message.senderId !== currentUserId) {
      return message;
    }
  }

  return null;
};

const formatContactJoinTime = (joinTime: string): string => {
  const date = new Date(joinTime);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

const handleTabChange = (tab: 'chat' | 'contacts' | 'settings'): void => {
  activeTab.value = tab;
  if (tab !== 'contacts') {
    return;
  }

  syncSelectedContactWithConversation(conversationsStore.activeConversation);
  if (!selectedContactId.value) {
    selectedContactId.value = contactsStore.items[0]?.id ?? '';
  }
};

const handleSelectContact = (contactId: string): void => {
  selectedContactId.value = contactId;
  isEditingAlias.value = false;
  aliasDraft.value = '';
};

const startAliasEdit = (): void => {
  if (!selectedContact.value) {
    return;
  }

  aliasDraft.value = selectedContact.value.alias ?? '';
  isEditingAlias.value = true;
};

const cancelAliasEdit = (): void => {
  isEditingAlias.value = false;
  aliasDraft.value = '';
};

const saveSelectedContactAlias = async (): Promise<void> => {
  if (!selectedContact.value || savingAlias.value) {
    return;
  }

  savingAlias.value = true;

  try {
    const trimmedAlias = aliasDraft.value.trim();
    let nextContact: Contact | null = null;
    const updateAliasAction = Reflect.get(contactsStore, 'updateContactAlias');
    if (typeof updateAliasAction === 'function') {
      nextContact = await updateAliasAction.call(contactsStore, selectedContact.value.id, trimmedAlias) as Contact;
    } else {
      const response = await apiClient.patch<Contact>(`/contacts/${selectedContact.value.id}`, {
        alias: trimmedAlias,
      });
      const targetIndex = contactsStore.items.findIndex((contact) => contact.id === selectedContact.value?.id);
      if (targetIndex >= 0) {
        contactsStore.items.splice(targetIndex, 1, response.data);
      }
      nextContact = response.data;
    }

    if (nextContact) {
      const nextTitle = nextContact.alias || nextContact.user.displayName || nextContact.user.username;
      conversationsStore.items = conversationsStore.items.map((conversation) => {
        if (
            conversation.type === 'DIRECT' &&
            conversation.members.some((member) => member.id === nextContact?.user.id)
        ) {
          return {
            ...conversation,
            title: nextTitle,
          };
        }

        return conversation;
      });
    }
    isEditingAlias.value = false;
  } finally {
    savingAlias.value = false;
  }
};

const persistPreferences = (): void => {
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences.value));
};

const applyTheme = (theme: ThemeId): void => {
  document.documentElement.dataset.theme = theme;
};

const clearTheme = (): void => {
  document.documentElement.removeAttribute('data-theme');
};

const setTheme = (theme: ThemeId): void => {
  preferences.value.theme = theme;
};

const toggleNotifications = (): void => {
  preferences.value.notificationsEnabled = !preferences.value.notificationsEnabled;
};

const toggleDarkTheme = (): void => {
  preferences.value.theme = isDarkTheme.value ? DEFAULT_THEME : DARK_THEME;
};

const bootstrap = async (): Promise<void> => {
  const nextAccessToken = await authStore.ensureFreshSession();
  if (!nextAccessToken) {
    await router.replace({name: 'login'});
    return;
  }

  connect();
  const results = await Promise.allSettled([contactsStore.fetchContacts(), conversationsStore.fetchConversations()]);
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      return;
    }

    const requestName = index === 0 ? 'contacts' : 'conversations';
    console.warn(`[bootstrap] ${requestName} request failed`, result.reason);
  });

  if (!selectedContactId.value) {
    const firstContact = contactsStore.items[0];
    if (firstContact) {
      selectedContactId.value = firstContact.id;
    }
  }
};

const restoreSessionAndConnection = async (): Promise<void> => {
  const nextAccessToken = await authStore.ensureFreshSession();
  if (!nextAccessToken) {
    disconnect();
    if (router.currentRoute.value.name !== 'login') {
      await router.replace({name: 'login'});
    }
    return;
  }

  connect();
};

const handleWindowFocus = (): void => {
  void restoreSessionAndConnection();
};

const handleVisibilityChange = (): void => {
  if (document.visibilityState !== 'visible') {
    return;
  }

  void restoreSessionAndConnection();
};

const handleSelectConversation = async (conversation: Conversation): Promise<void> => {
  conversationsStore.setActiveConversation(conversation.id);
  await messagesStore.fetchMessages(conversation.id, {limit: 10});
  messageListScrollToken.value += 1;
  const currentUserId = authStore.user?.id;
  const latestIncomingMessage = currentUserId ? getLatestIncomingMessage(messagesStore.getMessages(conversation.id), currentUserId) : null;
  if (latestIncomingMessage) {
    markRead(conversation.id, latestIncomingMessage.id);
    conversationsStore.markConversationRead(conversation.id);
  }
  const latestLoadedMessage = messagesStore.getMessages(conversation.id).at(-1);
  syncConversation(conversation.id, latestLoadedMessage?.sequence);
};

const handleConversationSidebarSelect = async (conversation: Conversation): Promise<void> => {
  if (activeTab.value !== 'chat') {
    return;
  }

  await handleSelectConversation(conversation);
};

const uploadAttachment = async (file: File): Promise<Attachment> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<Attachment>('/uploads', formData, {
    headers: {'Content-Type': 'multipart/form-data'},
  });
  return response.data;
};

const getMessageTypeFromAttachment = (attachment: Attachment | null): 'TEXT' | 'VOICE' => {
  if (!attachment) {
    return 'TEXT';
  }

  return attachment.mimeType.startsWith('audio/') ? 'VOICE' : 'TEXT';
};

const buildReplyPreview = (message: Pick<Message, 'id' | 'content' | 'sender' | 'recalledAt'>): Message['replyToMessage'] => {
  return {
    id: message.id,
    content: message.recalledAt ? '原消息已撤回' : message.content,
    sender: message.sender,
    recalledAt: message.recalledAt,
  };
};

const createClientMessageId = (): string => {
  // 前端只生成消息幂等键，真正的 conversationId / messageId 仍由后端创建。
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

const appendOptimisticOutgoingMessage = (
    conversationId: string,
    currentUser: NonNullable<typeof authStore.user>,
    payload: {
      clientMessageId: string;
      type: Message['type'];
      content: string;
      attachment: Attachment | null;
      replyToMessage: Message['replyToMessage'];
    },
): Message => {
  const optimisticMessage: Message = {
    id: payload.clientMessageId,
    conversationId,
    senderId: currentUser.id,
    sender: currentUser,
    type: payload.type,
    content: payload.content,
    clientMessageId: payload.clientMessageId,
    attachment: payload.attachment,
    replyToMessage: payload.replyToMessage,
    recalledAt: null,
    sequence: Date.now(),
    createdAt: new Date().toISOString(),
    status: 'sending',
  };

  messagesStore.appendOptimisticMessage(conversationId, optimisticMessage);
  return optimisticMessage;
};

const handleSendMessage = async (payload: { content: string; file: File | null }): Promise<void> => {
  const conversation = conversationsStore.activeConversation;
  const currentUser = authStore.user;
  if (!conversation || !currentUser) {
    return;
  }

  const manualReplyMessage = uiStore.replyingMessage;
  const trimmedContent = payload.content.trim();
  let attachment: Attachment | null = null;
  let attachmentClientMessageId = '';
  let textClientMessageId = '';
  try {
    if (payload.file) {
      attachment = await uploadAttachment(payload.file);
    }

    if (attachment) {
      attachmentClientMessageId = createClientMessageId();
      const attachmentMessageType = getMessageTypeFromAttachment(attachment);
      const attachmentMessageContent = attachment.fileName;
      appendOptimisticOutgoingMessage(conversation.id, currentUser, {
        clientMessageId: attachmentClientMessageId,
        type: attachmentMessageType,
        content: attachmentMessageContent,
        attachment,
        replyToMessage: manualReplyMessage ? buildReplyPreview(manualReplyMessage) : null,
      });

      const attachmentSocketPayload: {
        conversationId: string;
        type: 'TEXT' | 'VOICE';
        content: string;
        clientMessageId: string;
        attachmentId?: string;
        replyToMessageId?: string;
      } = {
        conversationId: conversation.id,
        type: attachmentMessageType,
        content: attachmentMessageContent,
        clientMessageId: attachmentClientMessageId,
        attachmentId: attachment.id,
      };

      if (manualReplyMessage?.id) {
        attachmentSocketPayload.replyToMessageId = manualReplyMessage.id;
      }

      if (!trimmedContent) {
        const sent = sendMessage(attachmentSocketPayload);
        if (!sent) {
          messagesStore.markMessageFailed(conversation.id, attachmentClientMessageId);
          return;
        }
        uiStore.setReplyingMessage(null);
        return;
      }

      const attachmentMessageId = await sendMessageAndWaitAck(attachmentSocketPayload);
      if (!attachmentMessageId) {
        return;
      }

      textClientMessageId = createClientMessageId();
      appendOptimisticOutgoingMessage(conversation.id, currentUser, {
        clientMessageId: textClientMessageId,
        type: 'TEXT',
        content: trimmedContent,
        attachment: null,
        replyToMessage: {
          id: attachmentMessageId,
          content: attachmentMessageContent,
          sender: currentUser,
          recalledAt: null,
        },
      });

      const textSent = sendMessage({
        conversationId: conversation.id,
        type: 'TEXT',
        content: trimmedContent,
        clientMessageId: textClientMessageId,
        replyToMessageId: attachmentMessageId,
      });

      if (!textSent) {
        messagesStore.markMessageFailed(conversation.id, textClientMessageId);
        return;
      }

      uiStore.setReplyingMessage(null);
      return;
    }

    textClientMessageId = createClientMessageId();
    appendOptimisticOutgoingMessage(conversation.id, currentUser, {
      clientMessageId: textClientMessageId,
      type: 'TEXT',
      content: trimmedContent,
      attachment: null,
      replyToMessage: manualReplyMessage ? buildReplyPreview(manualReplyMessage) : null,
    });

    const textSocketPayload: {
      conversationId: string;
      type: 'TEXT';
      content: string;
      clientMessageId: string;
      replyToMessageId?: string;
    } = {
      conversationId: conversation.id,
      type: 'TEXT',
      content: trimmedContent,
      clientMessageId: textClientMessageId,
    };

    if (manualReplyMessage?.id) {
      textSocketPayload.replyToMessageId = manualReplyMessage.id;
    }

    const sent = sendMessage(textSocketPayload);
    if (!sent) {
      messagesStore.markMessageFailed(conversation.id, textClientMessageId);
      return;
    }

    uiStore.setReplyingMessage(null);
  } catch {
    if (attachmentClientMessageId) {
      messagesStore.markMessageFailed(conversation.id, attachmentClientMessageId);
    }
    if (textClientMessageId) {
      messagesStore.markMessageFailed(conversation.id, textClientMessageId);
    }
  }
};

const handleRecallMessage = (messageId: string): void => {
  recallMessage(messageId);
};

const loadMoreMessages = async (): Promise<void> => {
  const conversationId = currentConversationId.value;
  const firstMessage = currentMessages.value[0];
  if (!conversationId || !firstMessage) {
    return;
  }
  await messagesStore.fetchMessages(conversationId, {beforeSequence: firstMessage.sequence});
};

const openDirectConversation = async (targetUserId: string): Promise<void> => {
  const response = await apiClient.post<Conversation>('/conversations/direct', {targetUserId});
  conversationsStore.upsertConversation(response.data);
  await contactsStore.fetchContacts();
  activeTab.value = 'chat';
  await handleSelectConversation(response.data);
};

const handleCreateGroupFromConversation = async (payload: { memberIds: string[]; name: string }): Promise<void> => {
  const currentUser = authStore.user;
  const currentConversation = conversationsStore.activeConversation;
  if (!currentUser || !currentConversation || currentConversation.type !== 'DIRECT') {
    return;
  }

  const existingMemberIds = currentConversation.members
      .filter((member) => member.id !== currentUser.id)
      .map((member) => member.id);
  const memberIds = Array.from(new Set([...existingMemberIds, ...payload.memberIds]));

  if (memberIds.length === 0) {
    return;
  }

  const response = await apiClient.post<Conversation>('/conversations/group', {
    name: payload.name.trim(),
    memberIds,
  });

  conversationsStore.upsertConversation(response.data);
  activeTab.value = 'chat';
  await handleSelectConversation(response.data);
};

const handleLogout = async (): Promise<void> => {
  disconnect();
  authStore.logout();
  await router.replace({name: 'login'});
};

watch(
    preferences,
    (nextPreferences) => {
      applyTheme(nextPreferences.theme);
      persistPreferences();
    },
    {deep: true, immediate: true},
);

watch(
    () => conversationsStore.activeConversation,
    (conversation) => {
      syncSelectedContactWithConversation(conversation);
    },
    {immediate: true},
);

watch(
    () => contactsStore.items,
    (contacts) => {
      if (contacts.length === 0) {
        selectedContactId.value = '';
        return;
      }

      if (!selectedContactId.value) {
        syncSelectedContactWithConversation(conversationsStore.activeConversation);
      }

      const existingContact = contacts.find((contact) => contact.id === selectedContactId.value);
      if (!existingContact) {
        selectedContactId.value = contacts[0]?.id ?? '';
      }

      if (!isEditingAlias.value) {
        aliasDraft.value = '';
      }
    },
    {immediate: true},
);

onMounted(async () => {
  await bootstrap();
  if (conversationsStore.activeConversation) {
    await handleSelectConversation(conversationsStore.activeConversation);
  }

  window.addEventListener('focus', handleWindowFocus);
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onBeforeUnmount(() => {
  window.removeEventListener('focus', handleWindowFocus);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  clearTheme();
});
</script>
