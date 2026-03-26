<template>
  <section class="settings-page">
    <div class="settings-shell">
      <aside class="settings-sidebar">
        <section class="settings-profile-card">
          <div class="settings-profile-card__top">
            <p class="eyebrow">设置</p>
            <button class="settings-logout" type="button" @click="handleLogout">退出登录</button>
          </div>

          <div class="settings-profile-card__avatar">
            <img
                v-if="profileForm.avatarUrl"
                :src="profileForm.avatarUrl"
                :alt="`${profileForm.displayName} 的头像`"
            />
            <span v-else>{{ avatarFallback }}</span>
          </div>

          <!--          <div class="settings-profile-card__meta">-->
          <!--            <h1>{{ profileForm.displayName || '未设置昵称' }}</h1>-->
          <!--            <p>@{{ profileForm.username || 'unknown' }}</p>-->
          <!--          </div>-->

          <div class="settings-profile-card__status">
            <span class="settings-profile-card__status-dot"></span>
            当前在线
          </div>

          <div class="settings-summary-list">
            <div class="settings-summary-item">
              <span>昵称</span>
              <strong>{{ authStore.user?.displayName }}</strong>
            </div>
            <div class="settings-summary-item">
              <span>账号</span>
              <strong>{{ authStore.user?.loginId || authStore.user?.username }}</strong>
            </div>
            <div class="settings-summary-item">
              <span>加入时间</span>
              <strong>{{ formatTime(authStore.user?.joinTime) }}</strong>
            </div>
            <div class="settings-summary-item">
              <span>个性签名</span>
              <strong>{{ authStore.user?.slogan || '这个人很神秘，什么都没留下' }}</strong>
            </div>
          </div>
        </section>
      </aside>

      <main class="settings-main">
        <!--        <header class="settings-header">-->
        <!--          <div>-->
        <!--            <h2 class="settings-title">账户设置</h2>-->
        <!--          </div>-->
        <!--        </header>-->

        <section class="settings-panel">
          <div class="settings-panel__header">
            <div>
              <h3>基础资料</h3>
            </div>
            <span v-if="profileMessage" class="settings-message">{{ profileMessage }}</span>
          </div>

          <form class="settings-form settings-form--profile" @submit.prevent="handleProfileSave">
            <div class="settings-avatar-editor">
              <button class="settings-avatar-editor__trigger" type="button" @click="openAvatarPicker">
                <img
                    v-if="displayAvatarUrl"
                    :src="displayAvatarUrl"
                    :alt="`${profileForm.displayName} 的头像`"
                    class="settings-avatar-editor__image"
                />
                <span v-else class="settings-avatar-editor__fallback">{{ avatarFallback }}</span>
              </button>
              <div class="settings-identity-card__item" style="position: absolute;left: 10px;bottom: 10px;">
                <span>上传你的新头像</span>
              </div>
              <!--              <div class="settings-avatar-editor__meta">-->
              <!--                <strong>头像</strong>-->
              <!--                <button class="ghost settings-avatar-editor__button" type="button" @click="openAvatarPicker">-->
              <!--                  更换头像-->
              <!--                </button>-->
              <!--              </div>-->
              <input
                  ref="avatarInputRef"
                  class="settings-avatar-editor__input"
                  type="file"
                  accept="image/*"
                  @change="handleAvatarSelected"
              />
              <!--                            <div class="settings-identity-card__item">-->
              <!--                              <span>用户名</span>-->
              <!--                              <strong>{{ profileForm.username }}</strong>-->
              <!--                            </div>-->
              <!--                            <div class="settings-identity-card__item">-->
              <!--                              <span>昵称</span>-->
              <!--                              <strong>{{ profileForm.displayName }}</strong>-->
              <!--                            </div>-->
            </div>


            <!--            <div class="settings-identity-card">-->
            <!--              <div class="settings-identity-card__item">-->
            <!--                <span>用户名</span>-->
            <!--                <strong>{{ profileForm.username }}</strong>-->
            <!--              </div>-->
            <!--              <div class="settings-identity-card__item">-->
            <!--                <span>当前头像源</span>-->
            <!--                <strong>{{ // croppedAvatarFile ? '本次已重新裁剪' : '使用已保存头像' }}</strong>-->
            <!--                <small>{{ croppedAvatarFile ? croppedAvatarFile.name : '未选择新头像' }}</small>-->
            <!--              </div>-->
            <!--            </div>-->

            <label class="settings-field settings-field--full">
              <span>修改昵称：</span>
              <input
                  v-model.trim="profileForm.displayName"
                  class="settings-input"
                  type="text"
                  maxlength="24"
                  placeholder="请输入昵称"
              />
            </label>

            <label class="settings-field settings-field--full">
              <span>个性签名：</span>
              <input
                  v-model.trim="profileForm.slogan"
                  class="settings-input"
                  type="text"
                  maxlength="80"
                  placeholder="介绍一下自己"
              />
            </label>

            <div class="settings-actions">
              <button class="primary settings-primary" type="submit" :disabled="profileSaving">
                {{ profileSaving ? '保存中...' : '保存资料' }}
              </button>
            </div>
          </form>
        </section>

        <!--        <section class="settings-panel">-->
        <!--          <div class="settings-panel__header">-->
        <!--            <div>-->
        <!--              <h3>密码设置</h3>-->
        <!--              <p class="muted">当前版本暂不支持修改密码，后续会补完整安全流程。</p>-->
        <!--            </div>-->
        <!--          </div>-->
        <!--          <div class="settings-disabled-card">-->
        <!--            <div class="settings-disabled-card__icon">!</div>-->
        <!--            <div>-->
        <!--              <strong>密码修改暂未开放</strong>-->
        <!--              <p class="muted">为了避免只改前端不改服务端的假入口，这里先关闭，后续会和后端校验、二次确认一起上线。</p>-->
        <!--            </div>-->
        <!--          </div>-->
        <!--        </section>-->
      </main>
    </div>

    <ImageCropperDialog
        v-model:confirming="cropperConfirming"
        :visible="cropperVisible"
        :source-url="cropSourceUrl"
        :file-name="cropSourceFileName"
        eyebrow="头像裁剪"
        title="调整头像范围"
        description="直接拖动裁剪框，截取你想展示的头像区域。"
        @close="closeCropper"
        @confirm="handleAvatarCropConfirm"
        @error="handleCropperError"
    />
  </section>
</template>

<script setup lang="ts">
import axios from 'axios';
import {computed, onBeforeUnmount, ref} from 'vue';
import {useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth';
import {useSocketConnection} from '@/composables/useSocketConnection';
import ImageCropperDialog from '@/components/ImageCropperDialog.vue';
import type {UserProfile} from '@/types';

interface ProfileFormState {
  loginId: string;
  displayName: string;
  slogan: string;
  avatarUrl: string;
}

const authStore = useAuthStore();
const router = useRouter();
const {disconnect} = useSocketConnection();

const currentUser = authStore.user;

const profileForm = ref<ProfileFormState>({
  loginId: currentUser?.loginId ?? currentUser?.username ?? '',
  displayName: currentUser?.displayName ?? '',
  slogan: currentUser?.slogan ?? '',
  avatarUrl: currentUser?.avatarUrl ?? '',
});

const profileMessage = ref('');
const profileSaving = ref(false);
const avatarInputRef = ref<HTMLInputElement | null>(null);
const avatarPreviewUrl = ref('');
const croppedAvatarFile = ref<File | null>(null);
const cropperVisible = ref(false);
const cropperConfirming = ref(false);
const cropSourceUrl = ref('');
const cropSourceFileName = ref('avatar.png');

const avatarFallback = computed(() => {
  const source = profileForm.value.displayName || profileForm.value.loginId || '?';
  return source.slice(0, 1).toUpperCase();
});

const displayAvatarUrl = computed(() => avatarPreviewUrl.value || profileForm.value.avatarUrl);

const revokeObjectUrl = (url: string): void => {
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

const openAvatarPicker = (): void => {
  avatarInputRef.value?.click();
};

const formatTime = (time: string | undefined) => {
  if (!time) {
    return '';
  }
  return new Date(new Date(time).getTime()).toLocaleString();
}

const closeCropper = (): void => {
  cropperVisible.value = false;
  revokeObjectUrl(cropSourceUrl.value);
  cropSourceUrl.value = '';
  if (avatarInputRef.value) {
    avatarInputRef.value.value = '';
  }
};

const handleAvatarSelected = (event: Event): void => {
  const input = event.target as HTMLInputElement;
  const selectedFile = input.files?.[0];
  if (!selectedFile) {
    return;
  }

  revokeObjectUrl(cropSourceUrl.value);
  cropSourceUrl.value = URL.createObjectURL(selectedFile);
  cropSourceFileName.value = selectedFile.name;
  cropperVisible.value = true;
};

const handleAvatarCropConfirm = (payload: { file: File; previewUrl: string }): void => {
  revokeObjectUrl(avatarPreviewUrl.value);
  avatarPreviewUrl.value = payload.previewUrl;
  croppedAvatarFile.value = payload.file;
  closeCropper();
};

const extractApiErrorMessage = (error: unknown, fallbackMessage: string): string => {
  if (!axios.isAxiosError(error) || !error.response?.data) {
    return fallbackMessage;
  }

  const responseData = error.response.data as { message?: string | string[] };
  if (Array.isArray(responseData.message)) {
    return responseData.message[0] ?? fallbackMessage;
  }

  if (typeof responseData.message === 'string' && responseData.message) {
    return responseData.message;
  }

  return fallbackMessage;
};

const handleCropperError = (message: string): void => {
  profileMessage.value = message;
};

const handleProfileSave = async (): Promise<void> => {
  if (!authStore.user) {
    profileMessage.value = '当前未获取到用户信息';
    return;
  }

  if (!profileForm.value.displayName.trim()) {
    profileMessage.value = '昵称不能为空';
    return;
  }

  profileSaving.value = true;
  try {
    const nextUser: UserProfile = await authStore.updateProfile({
      displayName: profileForm.value.displayName.trim(),
      slogan: profileForm.value.slogan.trim(),
      avatar: croppedAvatarFile.value,
    });
    profileForm.value.displayName = nextUser.displayName;
    profileForm.value.slogan = nextUser.slogan ?? '';
    profileForm.value.avatarUrl = nextUser.avatarUrl ?? '';
    revokeObjectUrl(avatarPreviewUrl.value);
    avatarPreviewUrl.value = '';
    croppedAvatarFile.value = null;
    profileMessage.value = '资料已保存';
  } catch (error: unknown) {
    profileMessage.value = extractApiErrorMessage(error, '资料保存失败，请稍后重试');
  } finally {
    profileSaving.value = false;
  }
};

const handleLogout = async (): Promise<void> => {
  disconnect();
  authStore.logout();
  await router.push({name: 'login'});
};

onBeforeUnmount(() => {
  revokeObjectUrl(cropSourceUrl.value);
  revokeObjectUrl(avatarPreviewUrl.value);
});
</script>

<style scoped>
.settings-page {
  height: 100%;
  padding: 24px;
  background: radial-gradient(circle at top right, color-mix(in srgb, var(--accent) 10%, transparent), transparent 34%),
  linear-gradient(180deg, color-mix(in srgb, var(--bg-soft) 64%, white 36%) 0%, var(--bg-elevated) 100%);
  min-height: 100%;
}

.settings-shell {
  display: grid;
  grid-template-columns: minmax(260px, 320px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.settings-sidebar,
.settings-main {
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.settings-profile-card,
.settings-panel,
.settings-header {
  border: 1px solid var(--border);
  border-radius: 20px;
  background: color-mix(in srgb, var(--bg-panel) 86%, white 14%);
  box-shadow: var(--shadow-soft);
  backdrop-filter: blur(10px);
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.settings-profile-card {
  padding: 22px;
  display: grid;
  gap: 18px;

}

.settings-profile-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.settings-logout {
  min-width: 84px;
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--fail) 24%, var(--border) 76%);
  background: color-mix(in srgb, var(--fail) 8%, var(--bg-panel) 92%);
  color: color-mix(in srgb, var(--fail) 72%, var(--text-main) 28%);
  font-size: 12px;
  font-weight: 600;
  transition: background 180ms ease, border-color 180ms ease, transform 180ms ease;
}

.settings-logout:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--fail) 40%, var(--border) 60%);
  background: color-mix(in srgb, var(--fail) 12%, var(--bg-panel) 88%);
}

.settings-logout:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--fail) 16%, transparent);
}

.settings-profile-card__avatar {
  display: grid;
  place-items: center;
  width: 92px;
  height: 92px;
  overflow: hidden;
  border-radius: 12px;
  background: color-mix(in srgb, var(--accent) 18%, var(--bg-panel) 82%);
  color: color-mix(in srgb, var(--accent) 72%, var(--text-main) 28%);
  font-size: 32px;
  font-weight: 700;
  border: 4px solid color-mix(in srgb, var(--bg-panel) 88%, transparent);
  box-shadow: var(--shadow-soft);
}

.settings-profile-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.settings-profile-card__meta h2 {
  margin: 0;
}

.settings-profile-card__meta h1 {
  margin: 0 0 6px;
  font-size: 22px;
  line-height: 1.1;
  color: var(--text-main);
}

.settings-profile-card__meta p {
  margin: 0;
  color: var(--text-soft);
  font-size: 13px;
}

.settings-profile-card__status {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-panel);
  color: var(--text-soft);
  font-size: 12px;
}

.settings-profile-card__status-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--success);
}

.settings-summary-list {
  display: grid;
  gap: 12px;
}

.settings-summary-item {
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
}

.settings-summary-item span {
  display: block;
  margin-bottom: 6px;
  color: var(--text-faint);
  font-size: 12px;
}

.settings-summary-item strong {
  color: var(--text-main);
  font-size: 14px;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.settings-main {
  display: grid;
  gap: 20px;
}

.settings-header {
  padding: 22px 24px;
}

.settings-title {
  margin: 0 0 8px;
  font-size: 28px;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--text-main);
}

.settings-subtitle {
  margin: 0;
  color: var(--text-soft);
  font-size: 14px;
}

.settings-panel {
  padding: 24px;
}

.settings-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.settings-panel__header h3 {
  margin: 0 0 6px;
  font-size: 20px;
  color: var(--text-main);
}

.settings-form {
  display: grid;
  //grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.settings-form--profile {
  align-items: start;
}

.settings-avatar-editor,
.settings-identity-card,
.settings-disabled-card {
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--bg-soft);
}

.settings-avatar-editor {
  //display: grid;
  display: flex;
  justify-content: center;
  //grid-template-columns: auto 1fr;
  //gap: 16px;
  //align-items: center;
  padding: 18px;
  //width: auto;
  position: relative;
}

.settings-avatar-editor__trigger {
  width: 96px;
  height: 96px;
  padding: 0;
  border: 0;
  border-radius: 16px;
  overflow: hidden;
  background: color-mix(in srgb, var(--accent) 18%, var(--bg-panel) 82%);
  box-shadow: var(--shadow-soft);
}

.settings-avatar-editor__image,
.settings-avatar-editor__fallback {
  width: 100%;
  height: 100%;
}

.settings-avatar-editor__image {
  object-fit: cover;
}

.settings-avatar-editor__fallback {
  display: grid;
  place-items: center;
  font-size: 32px;
  font-weight: 700;
  color: color-mix(in srgb, var(--accent) 72%, var(--text-main) 28%);
}

.settings-avatar-editor__meta {
  display: grid;
  gap: 8px;
}

.settings-avatar-editor__meta strong {
  color: var(--text-main);
  font-size: 15px;
}

.settings-avatar-editor__button {
  width: fit-content;
}

.settings-avatar-editor__input {
  display: none;
}

.settings-identity-card {
  display: grid;
  gap: 12px;
  padding: 18px;
}

.settings-identity-card__item {
  //display: grid;
  //gap: 4px;
}

.settings-identity-card__item span,
.settings-identity-card__item small {
  color: var(--text-soft);
}

.settings-identity-card__item span {
  font-size: 12px;
}

.settings-identity-card__item strong {
  color: var(--text-main);
  font-size: 15px;
  word-break: break-word;
}

.settings-identity-card__item small {
  font-size: 12px;
}

.settings-field {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: center;
  gap: 10px 12px;
  font-size: 14px;
  color: var(--text-main);
}

.settings-field--full {
  grid-column: 1 / -1;
}

.settings-input {
  width: 100%;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--bg-panel);
  color: var(--text-main);
  font-size: 14px;
  transition: border-color 180ms ease, box-shadow 180ms ease, background 180ms ease;
}

.settings-input::placeholder {
  color: var(--text-faint);
}

.settings-input:focus {
  outline: none;
  border-color: var(--border-strong);
  box-shadow: 0 0 0 3px var(--theme-ring);
}

.settings-input--readonly {
  background: var(--bg-soft);
  color: var(--text-soft);
}

.settings-message {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 8%, var(--bg-panel) 92%);
  color: var(--text-main);
  border: 1px solid color-mix(in srgb, var(--accent) 20%, var(--border) 80%);
  font-size: 12px;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.settings-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}

.settings-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.settings-primary {
  min-width: 136px;
  height: 42px;
  padding: 0 20px;
  border-radius: 14px;
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-contrast);
  box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 22%, transparent);
}

.settings-primary:hover {
  border-color: color-mix(in srgb, var(--accent) 82%, var(--text-main) 18%);
  background: color-mix(in srgb, var(--accent) 88%, var(--text-main) 12%);
}

.settings-disabled-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px;
}

.settings-disabled-card__icon {
  width: 34px;
  height: 34px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: color-mix(in srgb, var(--warning) 16%, var(--bg-panel) 84%);
  color: color-mix(in srgb, var(--warning) 70%, var(--text-main) 30%);
  font-weight: 700;
}

.settings-disabled-card strong {
  display: block;
  margin-bottom: 6px;
  color: var(--text-main);
}

.settings-disabled-card p {
  margin: 0;
  line-height: 1.7;
}

@media (max-width: 1180px) {
  .settings-page {
    padding: 18px;
  }

  .settings-shell {
    gap: 16px;
  }
}

@media (max-width: 960px) {
  .settings-page {
    padding: 16px;
  }

  .settings-shell,
  .settings-form {
    grid-template-columns: 1fr;
  }

  .settings-avatar-editor {
    grid-template-columns: 1fr;
    justify-items: start;
  }

  .settings-field {
    grid-template-columns: 1fr;
  }

  .settings-input {
    width: 100%;
  }

  .settings-actions {
    justify-content: stretch;
  }

  .settings-primary {
    width: 100%;
  }

  .settings-header,
  .settings-panel__header {
    flex-direction: column;
  }

  .settings-profile-card__top {
    align-items: flex-start;
  }

  .settings-actions {
    justify-content: stretch;
  }

  .settings-primary,
  .settings-logout {
    width: 100%;
  }
}
</style>
