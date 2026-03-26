<template>
  <form ref="composerRef" class="composer" @submit.prevent="handleSubmit">
    <input
        ref="fileInputRef"
        class="composer__hidden-input"
        type="file"
        :accept="acceptedAttachmentFileTypes"
        @change="handleFileChange($event, 'file')"
    />
    <input
        ref="imageInputRef"
        class="composer__hidden-input"
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        @change="handleFileChange($event, 'image')"
    />

    <div class="composer__surface">
      <div class="composer__toolbar">
        <button class="composer__tool composer__tool--file" type="button" aria-label="附件" @click="openFilePicker">
          <span class="iconfont icon-wenjian1"></span>
        </button>
        <button class="composer__tool composer__tool--file" type="button" aria-label="图片" @click="openImagePicker">
          <span class="iconfont icon-tupian2"></span>
        </button>
        <button
            class="composer__tool"
            :class="{ 'composer__tool--active': showEmojiPanel }"
            type="button"
            aria-label="表情"
            @click="toggleEmojiPanel"
        >
          <span class="iconfont icon-biaoqing"></span>
        </button>
<!--        <button class="composer__tool" type="button" aria-label="截图" @click="handleCaptureScreen">-->
<!--          <span class="iconfont icon-jieping2"></span>-->
<!--        </button>-->
      </div>

      <div class="composer__editor">
        <div v-if="pendingAttachment" class="composer__attachment-card">
          <button class="composer__attachment-main" type="button" @click="openAttachmentPreview">
            <div v-if="attachmentPreviewUrl" class="composer__attachment-preview">
              <img :src="attachmentPreviewUrl" :alt="pendingAttachment.name"/>
            </div>
            <div v-else class="composer__attachment-icon">
              <span class="iconfont" :class="attachmentIconClass"></span>
            </div>

            <div class="composer__attachment-meta">
              <strong :title="pendingAttachment.name">{{ pendingAttachment.name }}</strong>
              <span>{{ attachmentTypeLabel }} · {{ attachmentMetaText }}</span>
            </div>
          </button>

          <div class="composer__attachment-actions">
            <button
                v-if="canPreviewPendingAttachment"
                class="composer__attachment-action"
                type="button"
                @click="openAttachmentPreview"
            >
              {{ attachmentPrimaryAction }}
            </button>
            <button
                class="composer__attachment-remove"
                type="button"
                aria-label="移除附件"
                @click="clearAttachment"
            >
              移除
            </button>
          </div>
        </div>

        <textarea
            ref="textareaRef"
            v-model="draft"
            class="composer__input"
            rows="5"
            @keydown.enter.exact.prevent="handleSubmit"
        />

        <div v-if="replyingMessage" class="composer__reply">
          <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            <span>{{ replyingMessage.sender.displayName }}:{{ replyingMessage.content }}</span>
          </div>
          <button
              type="button"
              class="ghost-cancel"
              style="width: 16px; height: 16px; border-radius: 50%; padding: 0; position: absolute; top: 50%; right: -20px; text-align: center; line-height: 20px; transform: translateY(-50%)"
              @click="$emit('clear-reply')"
          />
        </div>
      </div>

      <div class="composer__actions">
        <div class="composer__hint">
          <span>{{ hintText }}</span>
        </div>
        <div class="composer__action-group">
          <button class="composer__submit" type="submit" :disabled="!draft.trim() && !pendingAttachment">
            <span style="font-size: 14px; height: 100%;display: block">发送</span>
          </button>
        </div>
      </div>
    </div>

    <div v-if="showEmojiPanel" class="composer__emoji-panel">
      <button
          v-for="emoji in emojis"
          :key="emoji"
          class="composer__emoji"
          type="button"
          @click="insertEmoji(emoji)"
      >
        {{ emoji }}
      </button>
    </div>

    <FilePreviewDialog :file="pendingPreviewFile" @close="closeAttachmentPreview"/>
  </form>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref} from 'vue';
import FilePreviewDialog from '@/components/FilePreviewDialog.vue';
import type {Message} from '@/types';
import {
  ACCEPTED_ATTACHMENT_FILE_TYPES,
  canPreviewAttachment,
  getAttachmentIconClass,
  getAttachmentPrimaryAction,
  getAttachmentTypeLabel,
  type PreviewableFile,
} from '@/utils/attachment';

type FileSelectionKind = 'file' | 'image';

const emojis = [
  '\u{1F600}',
  '\u{1F601}',
  '\u{1F602}',
  '\u{1F604}',
  '\u{1F60A}',
  '\u{1F60E}',
  '\u{1F914}',
  '\u{1F62D}',
  '\u{1F634}',
  '\u{1F44D}',
  '\u{1F44F}',
  '\u{1F389}',
];

defineProps<{
  replyingMessage: Message | null;
}>();

const emit = defineEmits<{
  send: [payload: { content: string; file: File | null }];
  'clear-reply': [];
}>();

const draft = ref('');
const pendingAttachment = ref<File | null>(null);
const composerRef = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const imageInputRef = ref<HTMLInputElement | null>(null);
const textareaRef = ref<HTMLTextAreaElement | null>(null);
const attachmentObjectUrl = ref('');
const showEmojiPanel = ref(false);
const isAttachmentPreviewOpen = ref(false);
const captureMessage = ref('');
const acceptedAttachmentFileTypes = ACCEPTED_ATTACHMENT_FILE_TYPES;

const isImageAttachment = computed(() => Boolean(pendingAttachment.value?.type.startsWith('image/')));
const attachmentPreviewUrl = computed(() => (isImageAttachment.value ? attachmentObjectUrl.value : ''));
const canPreviewPendingAttachment = computed(() =>
    pendingAttachment.value ? canPreviewAttachment(pendingAttachment.value.type, pendingAttachment.value.name) : false,
);
const attachmentIconClass = computed(() =>
    pendingAttachment.value ? getAttachmentIconClass(pendingAttachment.value.type, pendingAttachment.value.name) : 'icon-file',
);
const attachmentTypeLabel = computed(() =>
    pendingAttachment.value ? getAttachmentTypeLabel(pendingAttachment.value.type, pendingAttachment.value.name) : '文件',
);
const attachmentPrimaryAction = computed(() =>
    pendingAttachment.value ? getAttachmentPrimaryAction(pendingAttachment.value.type, pendingAttachment.value.name) : '预览',
);
const pendingPreviewFile = computed<PreviewableFile | null>(() => {
  if (!pendingAttachment.value || !attachmentObjectUrl.value || !isAttachmentPreviewOpen.value) {
    return null;
  }

  return {
    name: pendingAttachment.value.name,
    url: attachmentObjectUrl.value,
    mimeType: pendingAttachment.value.type,
    size: pendingAttachment.value.size,
  };
});

const attachmentMetaText = computed(() => {
  if (!pendingAttachment.value) {
    return '';
  }

  const size = pendingAttachment.value.size;
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
});

const hintText = computed(() => {
  if (captureMessage.value) {
    return captureMessage.value;
  }

  if (pendingAttachment.value) {
    return isImageAttachment.value ? '已选择图片，可直接发送' : `已选择附件：${pendingAttachment.value.name}`;
  }
  return 'Enter 发送，Ctrl + Enter 换行';
});

const revokeObjectUrl = (url: string): void => {
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

const setAttachmentPreview = (file: File | null): void => {
  revokeObjectUrl(attachmentObjectUrl.value);
  attachmentObjectUrl.value = file ? URL.createObjectURL(file) : '';
};

const clearAttachment = (): void => {
  closeAttachmentPreview();
  pendingAttachment.value = null;
  setAttachmentPreview(null);
  showEmojiPanel.value = false;
  captureMessage.value = '';
};

const openAttachmentPreview = (): void => {
  if (!pendingAttachment.value || !canPreviewPendingAttachment.value) {
    return;
  }

  isAttachmentPreviewOpen.value = true;
};

const closeAttachmentPreview = (): void => {
  isAttachmentPreviewOpen.value = false;
};

const openFilePicker = (): void => {
  fileInputRef.value?.click();
};

const openImagePicker = (): void => {
  imageInputRef.value?.click();
};

const toggleEmojiPanel = (): void => {
  showEmojiPanel.value = !showEmojiPanel.value;
};

const stopMediaStream = (stream: MediaStream | null): void => {
  stream?.getTracks().forEach((track) => track.stop());
};

const captureStreamToFile = async (stream: MediaStream): Promise<File> => {
  const video = document.createElement('video');
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    const handleLoadedData = (): void => {
      cleanup();
      resolve();
    };
    const handleError = (): void => {
      cleanup();
      reject(new Error('截图内容加载失败'));
    };
    const cleanup = (): void => {
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('error', handleError);
    };

    video.addEventListener('loadeddata', handleLoadedData, { once: true });
    video.addEventListener('error', handleError, { once: true });
    void video.play().catch(() => undefined);
  });

  if (!video.videoWidth || !video.videoHeight) {
    throw new Error('未获取到截图尺寸');
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('截图上下文初始化失败');
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
        return;
      }

      reject(new Error('截图生成失败'));
    }, 'image/png');
  });

  return new File([blob], `chat-screenshot-${Date.now()}.png`, {
    type: 'image/png',
    lastModified: Date.now(),
  });
};

const handleCaptureScreen = async (): Promise<void> => {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    captureMessage.value = '当前浏览器不支持截图';
    return;
  }

  let stream: MediaStream | null = null;

  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        preferCurrentTab: true,
      } as MediaTrackConstraints,
      audio: false,
    });

    const screenshotFile = await captureStreamToFile(stream);
    pendingAttachment.value = screenshotFile;
    setAttachmentPreview(screenshotFile);
    showEmojiPanel.value = false;
    captureMessage.value = '截图已添加，可直接发送';
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) {
      captureMessage.value = '';
      return;
    }

    captureMessage.value = '截图失败，请重试';
  } finally {
    stopMediaStream(stream);
  }
};

const handleClickOutside = (event: PointerEvent): void => {
  if (!showEmojiPanel.value) {
    return;
  }

  const target = event.target;
  if (!(target instanceof Node)) {
    return;
  }

  if (composerRef.value?.contains(target)) {
    return;
  }

  showEmojiPanel.value = false;
};

const insertEmoji = async (emoji: string): Promise<void> => {
  const textarea = textareaRef.value;
  const selectionStart = textarea?.selectionStart ?? draft.value.length;
  const selectionEnd = textarea?.selectionEnd ?? draft.value.length;
  draft.value = `${draft.value.slice(0, selectionStart)}${emoji}${draft.value.slice(selectionEnd)}`;
  // showEmojiPanel.value = false;

  await nextTick();
  textareaRef.value?.focus();
  textareaRef.value?.setSelectionRange(selectionStart + emoji.length, selectionStart + emoji.length);
};

const handleSubmit = (): void => {
  if (!draft.value.trim() && !pendingAttachment.value) {
    return;
  }

  emit('send', {
    content: draft.value.trim(),
    file: pendingAttachment.value,
  });

  draft.value = '';
  clearAttachment();
};

const handleFileChange = (event: Event, _selectionKind: FileSelectionKind): void => {
  const input = event.target as HTMLInputElement;
  const selectedFile = input.files?.[0] ?? null;
  if (!selectedFile) {
    return;
  }

  pendingAttachment.value = selectedFile;
  setAttachmentPreview(selectedFile);
  showEmojiPanel.value = false;
  captureMessage.value = '';

  if (input) {
    input.value = '';
  }
};

onMounted(() => {
  window.addEventListener('pointerdown', handleClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', handleClickOutside);
  revokeObjectUrl(attachmentObjectUrl.value);
});
</script>
