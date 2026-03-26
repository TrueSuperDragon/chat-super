<template>
  <main class="auth-entry">
    <section class="auth-entry__shell">
      <section class="auth-entry__hero">
        <p class="eyebrow">superDragon IM</p>
        <p style="font-size: 28px;font-weight: bold;line-height: 1">进入SUPERDRAGON IM，马上开始沟通。</p>
        <p class="muted" style="line-height: 1">登录已有账号，或使用邀请码创建新账号。</p>
        <div class="auth-entry__highlights">
          <!--          <div class="auth-entry__highlight">-->
          <!--            <span>当前入口</span>-->
          <!--            <strong>{{ mode === 'login' ? '账号登录' : '邀请码注册' }}</strong>-->
          <!--          </div>-->
          <!--          <div class="auth-entry__highlight">-->
          <!--            <span>示例账号</span>-->
          <!--            <strong>账号：zhenZhen</strong>-->
          <!--            <br>-->
          <!--            <strong>密码：123456</strong>-->
          <!--          </div>-->
          <div class="auth-entry__highlight">
            <span>示例账号</span>
            <p style="margin-top: 10px;overflow: hidden">账号：superDragon</p>
            <p>密码：123456</p>
          </div>
        </div>
        <div class="password-strength" v-show="mode === 'register'"
             :class="`password-strength--level-${passwordAnalysis.level}`">
          <div class="password-strength__header">
            <span>密码强度</span>
            <strong>{{ passwordAnalysis.levelLabel || '未填写' }}</strong>
          </div>
          <div class="password-strength__bars" aria-hidden="true">
            <span class="password-strength__bar"
                  :class="{ 'password-strength__bar--active': passwordAnalysis.level >= 1 }"></span>
            <span class="password-strength__bar"
                  :class="{ 'password-strength__bar--active': passwordAnalysis.level >= 2 }"></span>
            <span class="password-strength__bar"
                  :class="{ 'password-strength__bar--active': passwordAnalysis.level >= 3 }"></span>
          </div>
          <p class="password-strength__hint">
            至少 {{ PASSWORD_MIN_LENGTH }} 位，且需包含大写字母、小写字母和数字
          </p>
          <div class="password-strength__rules">
            <span :class="{ 'password-strength__rule--passed': passwordAnalysis.checks.hasMinLength }">长度达标</span>
            <span :class="{ 'password-strength__rule--passed': passwordAnalysis.checks.hasUppercase }">大写字母</span>
            <span :class="{ 'password-strength__rule--passed': passwordAnalysis.checks.hasLowercase }">小写字母</span>
            <span :class="{ 'password-strength__rule--passed': passwordAnalysis.checks.hasNumber }">数字</span>
          </div>
        </div>
      </section>

      <section class="auth-card">
        <button
            ref="switchButtonRef"
            class="auth-card__switch"
            :class="{ 'auth-card__switch--rotating': switchAnimating }"
            type="button"
            :aria-label="mode === 'login' ? '切换到注册' : '切换到登录'"
            @click="toggleMode"
            @animationend="handleSwitchAnimationEnd"
        >
          ↺
        </button>

        <div class="auth-card__viewport">
          <div class="auth-card__track" :class="{ 'auth-card__track--register': mode === 'register' }">
            <section class="auth-card__panel">
              <p class="eyebrow">登录社区</p>
              <!--              <h2 class="auth-card__title">账号登录</h2>-->

              <form class="auth-form" @submit.prevent="handleLogin" style="margin-top: 120px">
                <el-input
                    v-model.trim="loginId"
                    class="auth-field"
                    placeholder="登录账号"
                    :prefix-icon="User"
                />
                <el-input
                    v-model="password"
                    class="auth-field"
                    type="password"
                    placeholder="密码"
                    :prefix-icon="Lock"
                    show-password
                />
                <button class="auth-form__submit" type="submit" :disabled="loading">
                  {{ loading ? '登录中...' : '登录' }}
                </button>
              </form>

              <el-alert
                  v-if="errorMessage"
                  class="auth-form__alert"
                  :closable="false"
                  show-icon
                  type="error"
                  :title="errorMessage"
              />
            </section>

            <section class="auth-card__panel">
              <p class="eyebrow">邀请码注册</p>

              <form class="auth-form" @submit.prevent="handleRegister">
                <div class="register-avatar">
                  <button class="register-avatar__trigger" type="button" @click="openAvatarPicker">
                    <img
                        v-if="avatarPreviewUrl"
                        :src="avatarPreviewUrl"
                        alt="头像预览"
                        class="register-avatar__image"
                    />

                    <span v-else class="register-avatar__fallback">
                      {{ registerAvatarFallback }}
                  <span style=" color: var(--text-faint);
                  font-size: 12px;">上传头像</span>
                    </span>
                  </button>
                  <div class="register-avatar__meta">
                    <div class="register-avatar__actions">
                    </div>
                  </div>
                  <input
                      ref="avatarInputRef"
                      class="register-avatar__input"
                      type="file"
                      accept="image/*"
                      @change="handleAvatarSelected"
                  />

                </div>


                <el-input
                    v-model.trim="registerForm.loginId"
                    class="auth-field"
                    placeholder="设置登录账号"
                    :prefix-icon="UserFilled"
                />
                <p class="password-strength__hint">登录账号用于后续登录，支持 4-24 位字母、数字、下划线或短横线，且需以字母开头</p>

                <el-input
                    v-model.trim="registerForm.displayName"
                    class="auth-field"
                    placeholder="昵称"
                    :prefix-icon="User"
                />

                <el-input
                    v-model="registerForm.password"
                    class="auth-field"
                    type="password"
                    placeholder="设置密码"
                    :prefix-icon="Lock"
                    show-password
                />

                <el-input
                    v-model="registerForm.confirmPassword"
                    class="auth-field"
                    type="password"
                    placeholder="确认密码"
                    :prefix-icon="CircleCheck"
                    show-password
                />
                <p v-if="isConfirmPasswordMismatch" class="password-strength__error">两次输入的密码不一致</p>
                <el-input
                    v-model.trim="registerForm.inviteCode"
                    class="auth-field"
                    placeholder="邀请码"
                    :prefix-icon="Key"
                />
                <button class="auth-form__submit" type="submit" :disabled="registering">
                  {{ registering ? '注册中...' : '提交注册' }}
                </button>
              </form>

              <el-alert
                  v-if="registerErrorMessage"
                  class="auth-form__alert"
                  :closable="false"
                  show-icon
                  type="error"
                  :title="registerErrorMessage"
              />
            </section>
          </div>
        </div>
      </section>
    </section>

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
  </main>
</template>

<script setup lang="ts">
import axios from 'axios';
import {computed, nextTick, onBeforeUnmount, ref} from 'vue';
import {useRouter} from 'vue-router';
import {CircleCheck, Key, Lock, User, UserFilled} from '@element-plus/icons-vue';
import ImageCropperDialog from '@/components/ImageCropperDialog.vue';
import {useAuthStore} from '@/stores/auth';
import {analyzePassword, PASSWORD_MIN_LENGTH} from '@/utils/password-policy';

type AuthMode = 'login' | 'register';

interface RegisterFormState {
  loginId: string;
  displayName: string;
  password: string;
  confirmPassword: string;
  inviteCode: string;
}

const LOGIN_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{3,23}$/;

const loginId = ref('superDragon');
const password = ref('123456');
const loading = ref(false);
const errorMessage = ref('');

const mode = ref<AuthMode>('login');
const registering = ref(false);
const registerErrorMessage = ref('');
const registerForm = ref<RegisterFormState>({
  loginId: '',
  displayName: '',
  password: '',
  confirmPassword: '',
  inviteCode: '',
});
const avatarInputRef = ref<HTMLInputElement | null>(null);
const avatarPreviewUrl = ref('');
const croppedAvatarFile = ref<File | null>(null);
const cropperVisible = ref(false);
const cropperConfirming = ref(false);
const cropSourceUrl = ref('');
const cropSourceFileName = ref('avatar.png');
const switchButtonRef = ref<HTMLButtonElement | null>(null);
const switchAnimating = ref(false);

const router = useRouter();
const authStore = useAuthStore();

const registerAvatarFallback = computed(() => {
  const source = registerForm.value.displayName.trim() || '新';
  return source.slice(0, 1).toUpperCase();
});

const passwordAnalysis = computed(() => analyzePassword(registerForm.value.password));

const isConfirmPasswordMismatch = computed(() => {
  if (!registerForm.value.confirmPassword) {
    return false;
  }
  return registerForm.value.password !== registerForm.value.confirmPassword;
});

function revokeObjectUrl(url: string): void {
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

async function toggleMode(): Promise<void> {
  mode.value = mode.value === 'login' ? 'register' : 'login';
  errorMessage.value = '';
  registerErrorMessage.value = '';

  switchAnimating.value = false;
  await nextTick();
  if (switchButtonRef.value) {
    void switchButtonRef.value.offsetWidth;
  }
  switchAnimating.value = true;
}

function handleSwitchAnimationEnd(): void {
  switchAnimating.value = false;
}

function openAvatarPicker(): void {
  avatarInputRef.value?.click();
}

function clearSelectedAvatar(): void {
  revokeObjectUrl(avatarPreviewUrl.value);
  avatarPreviewUrl.value = '';
  croppedAvatarFile.value = null;
}

function closeCropper(): void {
  cropperVisible.value = false;
  revokeObjectUrl(cropSourceUrl.value);
  cropSourceUrl.value = '';
  if (avatarInputRef.value) {
    avatarInputRef.value.value = '';
  }
}

function handleAvatarSelected(event: Event): void {
  const input = event.target as HTMLInputElement;
  const selectedFile = input.files?.[0];
  if (!selectedFile) {
    return;
  }

  revokeObjectUrl(cropSourceUrl.value);
  cropSourceUrl.value = URL.createObjectURL(selectedFile);
  cropSourceFileName.value = selectedFile.name;
  cropperVisible.value = true;
}

function extractApiErrorMessage(error: unknown, fallbackMessage: string): string {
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
}

function handleAvatarCropConfirm(payload: { file: File; previewUrl: string }): void {
  revokeObjectUrl(avatarPreviewUrl.value);
  avatarPreviewUrl.value = payload.previewUrl;
  croppedAvatarFile.value = payload.file;
  closeCropper();
}

function handleCropperError(message: string): void {
  registerErrorMessage.value = message;
}

async function handleLogin(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    await authStore.login(loginId.value, password.value);
    await router.push({name: 'chat'});
  } catch {
    errorMessage.value = '登录失败，请检查登录账号和密码';
  } finally {
    loading.value = false;
  }
}

async function handleRegister(): Promise<void> {
  registerErrorMessage.value = '';

  // if (!croppedAvatarFile.value) {
  //   registerErrorMessage.value = '请先选择并裁剪头像';
  //   return;
  // }

  if (!LOGIN_ID_PATTERN.test(registerForm.value.loginId.trim())) {
    registerErrorMessage.value = '登录账号需为 4-24 位字母、数字、下划线或短横线，且必须以字母开头';
    return;
  }

  if (!registerForm.value.displayName.trim()) {
    registerErrorMessage.value = '请填写昵称';
    return;
  }

  if (!passwordAnalysis.value.isValid) {
    registerErrorMessage.value = passwordAnalysis.value.validationMessage;
    return;
  }

  if (registerForm.value.password !== registerForm.value.confirmPassword) {
    registerErrorMessage.value = '两次输入的密码不一致';
    return;
  }

  if (!registerForm.value.inviteCode.trim()) {
    registerErrorMessage.value = '请填写邀请码';
    return;
  }

  registering.value = true;
  try {
    await authStore.register({
      loginId: registerForm.value.loginId.trim(),
      displayName: registerForm.value.displayName.trim(),
      password: registerForm.value.password,
      inviteCode: registerForm.value.inviteCode.trim(),
      avatar: croppedAvatarFile.value,
    });
    await router.push({name: 'chat'});
  } catch (error: unknown) {
    registerErrorMessage.value = extractApiErrorMessage(error, '注册失败，请检查邀请码或稍后重试');
  } finally {
    registering.value = false;
  }
}

onBeforeUnmount(() => {
  revokeObjectUrl(cropSourceUrl.value);
  revokeObjectUrl(avatarPreviewUrl.value);
});
</script>

<style scoped>
.auth-entry {
  --border: rgba(24, 24, 27, 0.08);
  --border-strong: rgba(24, 24, 27, 0.14);
  --text-main: #18181b;
  --text-soft: #71717a;
  --text-faint: #a8a29e;
  --bg-panel: #ffffff;
  --bg-soft: #fafaf9;
  --accent: #18181b;
  --accent-contrast: #ffffff;
  --success: #22c55e;
  --shadow-soft: 0 6px 20px rgba(24, 24, 27, 0.08);
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px;
  background: radial-gradient(circle at top, rgba(255, 255, 255, 0.9), transparent 28%),
  linear-gradient(180deg, #fafaf9 0%, #f5f5f4 100%);
}

.auth-entry__shell {
  width: min(1120px, 100%);
  display: grid;
  grid-template-columns: 1fr 460px;
  border: 1px solid var(--border);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.88);
  overflow: hidden;
  box-shadow: 0 30px 80px rgba(24, 24, 27, 0.12);
}

.auth-entry__hero {
  padding: 44px;
  border-right: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.7), rgba(250, 250, 249, 0.92));
}

.auth-entry__hero h1 {
  margin: 16px 0 10px;
  max-width: 520px;
  font-size: 56px;
  line-height: 0.98;
  letter-spacing: -0.06em;
}

.auth-entry__hero .muted {
  max-width: 480px;
  font-size: 16px;
  line-height: 1.8;
}

.auth-entry__highlights {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 28px;
}

.auth-entry__highlight {
  padding: 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid var(--border);
  line-height: 1;

  p {
    margin-top: 6px;
  }
}

.auth-entry__highlight span {
  display: block;
  color: var(--text-faint);
  font-size: 12px;
  margin-bottom: 8px;
}

.auth-entry__highlight strong {
  font-size: 18px;
}

.auth-card {
  position: relative;
  padding: 28px;
}

@keyframes btnRotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(-360deg);
  }
}

.auth-card__switch {
  position: absolute;
  top: 10px;
  right: 18px;
  width: 40px;
  height: 40px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-panel);
  color: var(--text-main);
  font-size: 22px;
  line-height: 1;
  box-shadow: var(--shadow-soft);
}

.auth-card__switch--rotating {
  animation: btnRotate .6s linear;
}


.auth-card__viewport {
  overflow: hidden;
  margin-top: 30px;
  height: 95%;
}

.auth-card__track {
  width: 200%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  transform: translateX(0);
  transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.auth-card__track--register {
  transform: translateX(-50%);
}

.auth-card__panel {
  position: relative;
  //padding: 22px 10px 10px;
  //margin: 22px 10px 10px;
  //transform: translate(20px, 10px);
}

.auth-card__title {
  margin: 14px 0 8px;
  font-size: 34px;
  line-height: 1.05;
  letter-spacing: -0.05em;
}

.auth-form {
  display: grid;
  gap: 14px;
  //margin-top: 144px;
}

.auth-form__submit {
  min-height: 48px;
  background: #1e1f20;
  color: #fff;
  border: 0;
  border-radius: 14px;
  box-shadow: 0 12px 24px rgba(24, 24, 27, 0.14);
  transition: background 180ms ease, transform 180ms ease, box-shadow 180ms ease;
}

.auth-form__submit:hover:not(:disabled) {
  background: #0f1113;
  transform: translateY(-1px);
  box-shadow: 0 16px 28px rgba(24, 24, 27, 0.16);
}

.auth-form__submit:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.auth-form__alert {
  margin-top: 14px;
}

.auth-form__alert :deep(.el-alert) {
  border-radius: 14px;
}

.auth-form__readonly {
  display: grid;
  gap: 6px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg-soft);
}

.auth-form__readonly span {
  color: var(--text-faint);
  font-size: 12px;
}

.auth-form__readonly-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.auth-field {
  display: block;
  width: 100%;
  height: 46px;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 0;

}

.auth-field :deep(.el-input) {
  width: 100%;
}

.auth-field :deep(.el-input__wrapper) {
  min-height: 46px;
  border-radius: 14px;
  background: var(--bg-panel);
  box-shadow: 0 0 0 1px var(--border) inset;
  padding: 0 14px;
  width: 100%;
}

.auth-field :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--border-strong) inset;
}

.auth-field :deep(.el-input__inner) {
  color: var(--text-main);
}

.auth-field :deep(.el-input__prefix),
.auth-field :deep(.el-input__suffix) {
  color: var(--text-soft);
}

.password-strength {
  display: grid;
  gap: 8px;
  margin-top: 100px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--bg-soft);
}

.password-strength__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: var(--text-soft);
}

.password-strength__header strong {
  color: var(--text-main);
  font-size: 13px;
}

.password-strength__bars {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.password-strength__bar {
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--border) 88%, white 12%);
}

.password-strength--level-1 .password-strength__bar--active {
  background: #ef4444;
}

.password-strength--level-2 .password-strength__bar--active {
  background: #f59e0b;
}

.password-strength--level-3 .password-strength__bar--active {
  background: #22c55e;
}

.password-strength__hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-soft);
}

.password-strength__rules {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.password-strength__rules span {
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--bg-panel);
  color: var(--text-faint);
  font-size: 11px;
  border: 1px solid var(--border);
}

.password-strength__rule--passed {
  color: var(--text-main) !important;
  border-color: color-mix(in srgb, var(--success) 40%, var(--border) 60%) !important;
  background: color-mix(in srgb, var(--success) 10%, white 90%) !important;
}

.password-strength__error {
  margin: -6px 0 0;
  color: #b91c1c;
  font-size: 12px;
}

.register-avatar {
  //display: grid;
  //grid-template-columns: auto 1fr;
  gap: 16px;
  align-items: center;
  padding: 14px;
  border-radius: 18px;
  //border: 1px solid var(--border);
  display: flex;
  justify-content: center;
  //background: var(--bg-soft);
}

.register-avatar__trigger {
  width: 84px;
  height: 84px;
  padding: 0;
  border: 1px solid var(--border);
  //border-radius: 999px;
  border-radius: 10px;
  overflow: hidden;
  //background-color: #0f766e;
  //background: color-mix(in srgb, var(--accent) 18%, white 82%);
  color: var(--text-main);
  box-shadow: 5px 5px 5px rgba(30, 31, 32, 0.36);
}

.register-avatar__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.register-avatar__fallback {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  font-size: 40px;
  font-weight: 700;
}

.register-avatar__meta {
  display: grid;
  gap: 6px;
}

.register-avatar__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.register-avatar__meta span {
  color: var(--text-soft);
  font-size: 12px;
  line-height: 1.6;
}

.register-avatar__button {
  justify-self: start;
  margin-top: 4px;
}

.register-avatar__input {
  display: none;
}

@media (max-width: 980px) {
  .auth-entry__shell {
    grid-template-columns: 1fr;
  }

  .auth-entry__hero {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
}

@media (max-width: 720px) {
  .auth-entry {
    padding: 16px;
  }

  .auth-entry__hero,
  .auth-card {
    padding: 22px;
  }


  .auth-entry__highlights {
    grid-template-columns: 1fr;
  }

  .register-avatar {
    grid-template-columns: 1fr;
    justify-items: start;
  }
}
</style>
