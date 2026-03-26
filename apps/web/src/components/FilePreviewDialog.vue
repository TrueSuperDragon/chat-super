<template>
  <teleport to="body">
    <div v-if="file" class="file-preview" @click.self="emit('close')">
      <section class="file-preview__panel">
        <header class="file-preview__header">
          <div class="file-preview__summary">
            <span class="file-preview__icon">
              <span class="iconfont" :class="iconClass"></span>
            </span>
            <div class="file-preview__meta">
              <strong :title="file.name">{{ file.name }}</strong>
              <span>{{ typeLabel }} · {{ formattedSize }}</span>
            </div>
          </div>

          <div class="file-preview__actions">
            <a class="file-preview__action" :href="file.url" :download="file.name">下载</a>
            <button class="file-preview__close" type="button" aria-label="关闭文件预览" @click="emit('close')">
              ×
            </button>
          </div>
        </header>

        <div class="file-preview__body">
          <img v-if="previewKind === 'image'" class="file-preview__image" :src="file.url" :alt="file.name" />

          <audio v-else-if="previewKind === 'audio'" class="file-preview__player" :src="file.url" controls preload="metadata" />

          <video
            v-else-if="previewKind === 'video'"
            class="file-preview__video"
            :src="file.url"
            controls
            preload="metadata"
            playsinline
          />

          <div v-else-if="previewKind === 'pdf'" class="file-preview__office-wrap">
            <div v-if="officePreviewError" class="file-preview__placeholder">{{ officePreviewError }}</div>
            <VueOfficePdf v-else class="file-preview__office" :src="file.url" @error="handleOfficeRenderError" />
          </div>

          <div v-else-if="previewKind === 'docx'" class="file-preview__office-wrap">
            <div v-if="officePreviewError" class="file-preview__placeholder">{{ officePreviewError }}</div>
            <VueOfficeDocx v-else class="file-preview__office" :src="file.url" @error="handleOfficeRenderError" />
          </div>

          <div v-else-if="previewKind === 'excel'" class="file-preview__office-wrap">
            <div v-if="officePreviewError" class="file-preview__placeholder">{{ officePreviewError }}</div>
            <VueOfficeExcel v-else class="file-preview__office" :src="file.url" @error="handleOfficeRenderError" />
          </div>

          <div
            v-else-if="previewKind === 'text'"
            class="file-preview__text-wrap"
            :class="{ 'file-preview__text-wrap--markdown': isMarkdownFile }"
          >
            <div v-if="loadingTextPreview" class="file-preview__placeholder">正在加载文件内容...</div>
            <div v-else-if="textPreviewError" class="file-preview__placeholder">{{ textPreviewError }}</div>
            <article
              v-else-if="isMarkdownFile"
              class="file-preview__markdown"
              v-html="renderedMarkdownContent"
              @click="handleMarkdownClick"
            ></article>
            <pre v-else class="file-preview__text">{{ textPreviewContent }}</pre>
          </div>

          <div v-else class="file-preview__placeholder">
            当前类型暂不支持内嵌预览，请使用右上角按钮下载后查看。
          </div>
        </div>
      </section>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import MarkdownIt from 'markdown-it';
import 'highlight.js/styles/github-dark.css';
import {
  formatFileSize,
  getAttachmentIconClass,
  getAttachmentKind,
  getAttachmentTypeLabel,
  isTextPreviewableAttachment,
  type PreviewableFile,
} from '@/utils/attachment';
import { decodePreviewText, isMarkdownFileName, parseCharsetFromContentType } from '@/utils/text-preview';

const VueOfficeDocx = defineAsyncComponent(async () => {
  await import('@vue-office/docx/lib/v3/index.css');
  const module = await import('@vue-office/docx/lib/v3/vue-office-docx.mjs');
  return module.default;
});

const VueOfficeExcel = defineAsyncComponent(async () => {
  await import('@vue-office/excel/lib/v3/index.css');
  const module = await import('@vue-office/excel/lib/v3/vue-office-excel.mjs');
  return module.default;
});

const VueOfficePdf = defineAsyncComponent(async () => {
  const module = await import('@vue-office/pdf/lib/v3/vue-office-pdf.mjs');
  return module.default;
});

const encodeTextForCopy = (content: string): string => {
  return btoa(encodeURIComponent(content).replace(/%([0-9A-F]{2})/g, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  ));
};

const decodeTextFromCopy = (encodedContent: string): string => {
  const binary = atob(encodedContent);
  const encodedUri = Array.from(binary)
    .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
    .join('');

  return decodeURIComponent(encodedUri);
};

const copyToClipboard = async (content: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(content);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
};

const markdownRenderer = new MarkdownIt({
  html: true,
  breaks: true,
  linkify: true,
  typographer: true,
});

markdownRenderer.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index];
  const content = token?.content ?? '';
  const rawInfo = token?.info?.trim() ?? '';
  const language = rawInfo.split(/\s+/)[0] || 'plaintext';
  const safeLanguage = hljs.getLanguage(language) ? language : 'plaintext';
  const copyPayload = encodeTextForCopy(content);
  const highlightedCode =
    safeLanguage !== 'plaintext'
      ? hljs.highlight(content, { language: safeLanguage, ignoreIllegals: true }).value
      : markdownRenderer.utils.escapeHtml(content);

  return `
    <div class="markdown-code">
      <div class="markdown-code__header">
        <span>${safeLanguage}</span>
        <button class="markdown-code__copy" type="button" data-copy="${copyPayload}">复制</button>
      </div>
      <pre class="hljs"><code>${highlightedCode}</code></pre>
    </div>
  `;
};

const props = defineProps<{
  file: PreviewableFile | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const textPreviewContent = ref('');
const textPreviewError = ref('');
const loadingTextPreview = ref(false);
const officePreviewError = ref('');

const previewKind = computed(() => {
  if (!props.file) {
    return 'file';
  }

  return getAttachmentKind(props.file.mimeType, props.file.name);
});

const iconClass = computed(() => {
  if (!props.file) {
    return 'icon-file';
  }

  return getAttachmentIconClass(props.file.mimeType, props.file.name);
});

const typeLabel = computed(() => {
  if (!props.file) {
    return '文件';
  }

  return getAttachmentTypeLabel(props.file.mimeType, props.file.name);
});

const formattedSize = computed(() => (props.file ? formatFileSize(props.file.size) : ''));
const isMarkdownFile = computed(() => (props.file ? isMarkdownFileName(props.file.name) : false));
const renderedMarkdownContent = computed(() => {
  const rawHtml = markdownRenderer.render(textPreviewContent.value);
  return DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['data-copy', 'target', 'rel'],
  });
});

watch(
  () => props.file,
  async (file, _previousFile, onCleanup) => {
    textPreviewContent.value = '';
    textPreviewError.value = '';
    loadingTextPreview.value = false;
    officePreviewError.value = '';

    if (!file || !isTextPreviewableAttachment(file.mimeType, file.name)) {
      return;
    }

    const controller = new AbortController();
    onCleanup(() => controller.abort());

    loadingTextPreview.value = true;
    try {
      const response = await fetch(file.url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const buffer = await response.arrayBuffer();
      const charsetHint = parseCharsetFromContentType(response.headers.get('content-type'));
      textPreviewContent.value = decodePreviewText(buffer, charsetHint);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      console.error('[file-preview] load text preview failed', error);
      textPreviewError.value = '文件内容加载失败';
    } finally {
      if (!controller.signal.aborted) {
        loadingTextPreview.value = false;
      }
    }
  },
  { immediate: true },
);

const handleOfficeRenderError = (error: unknown): void => {
  console.error('[file-preview] render office preview failed', error);
  officePreviewError.value = '文档渲染失败，请尝试下载后查看';
};

const handleMarkdownClick = async (event: MouseEvent): Promise<void> => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const copyButton = target.closest('.markdown-code__copy');
  if (!(copyButton instanceof HTMLElement)) {
    return;
  }

  const encodedContent = copyButton.dataset.copy;
  if (!encodedContent) {
    return;
  }

  const originalText = copyButton.textContent;
  await copyToClipboard(decodeTextFromCopy(encodedContent));
  copyButton.textContent = '已复制';

  window.setTimeout(() => {
    copyButton.textContent = originalText;
  }, 1200);
};
</script>

<style scoped>
.file-preview {
  position: fixed;
  inset: 0;
  z-index: 1400;
  display: grid;
  place-items: center;
  padding: clamp(12px, 2vh, 28px);
  background: rgba(8, 15, 26, 0.62);
  backdrop-filter: blur(16px);
}

.file-preview__panel {
  width: min(1080px, 100%);
  max-height: min(calc(100dvh - 24px), 920px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  border: 1px solid color-mix(in srgb, var(--border) 76%, transparent);
  border-radius: 28px;
  overflow: hidden;
  background:
    radial-gradient(circle at top right, color-mix(in srgb, var(--accent) 16%, transparent), transparent 28%),
    color-mix(in srgb, var(--bg-panel) 92%, transparent);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.22);
}

.file-preview__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent);
  background: color-mix(in srgb, var(--bg-elevated-strong) 88%, transparent);
}

.file-preview__summary,
.file-preview__actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.file-preview__summary {
  min-width: 0;
}

.file-preview__icon {
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  display: grid;
  place-items: center;
  border-radius: 18px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 18%, var(--bg-panel) 82%), var(--bg-panel));
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border) 78%);
  color: var(--accent);
  font-size: 22px;
  font-weight: 400;
  letter-spacing: 0;
}

.file-preview__icon .iconfont {
  font-size: 24px;
  line-height: 1;
}

.file-preview__meta {
  min-width: 0;
  display: grid;
}

.file-preview__meta strong,
.file-preview__meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-preview__meta strong {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-main);
}

.file-preview__meta span {
  color: var(--text-soft);
  font-size: 13px;
}

.file-preview__action,
.file-preview__close {
  height: 38px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--border) 70%);
  background: color-mix(in srgb, var(--accent) 12%, var(--bg-panel) 88%);
  color: var(--accent);
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
}

.file-preview__close {
  width: 38px;
  padding: 0;
  cursor: pointer;
}

.file-preview__body {
  min-height: 0;
  overflow: auto;
  padding: 24px;
  background: color-mix(in srgb, var(--bg-soft) 76%, transparent);
}

.file-preview__image,
.file-preview__video,
.file-preview__office-wrap,
.file-preview__text-wrap {
  width: 100%;
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  background: var(--bg-panel);
  box-shadow: var(--shadow-soft);
}

.file-preview__image {
  display: block;
  max-height: min(calc(100dvh - 200px), 720px);
  object-fit: contain;
}

.file-preview__video {
  display: block;
  max-height: min(calc(100dvh - 200px), 720px);
}

.file-preview__player {
  width: min(520px, 100%);
}

.file-preview__office-wrap {
  min-height: min(52dvh, 560px);
  max-height: min(calc(100dvh - 220px), 640px);
  overflow: auto;
}

.file-preview__office {
  min-height: min(52dvh, 560px);
  background: var(--bg-panel);
}

.file-preview__text-wrap {
  min-height: min(52dvh, 560px);
  max-height: min(calc(100dvh - 220px), 640px);
  padding: 0;
  overflow: hidden;
}

.file-preview__text-wrap--markdown {
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.file-preview__text {
  margin: 0;
  min-height: inherit;
  padding: 22px 24px;
  overflow: auto;
  font-family: "JetBrains Mono", "IBM Plex Mono", monospace;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-main);
  white-space: pre-wrap;
  word-break: break-word;
}

.file-preview__markdown {
  min-height: inherit;
  padding: 8px 4px 12px;
  overflow: auto;
  color: var(--text-main);
  line-height: 1.75;
}

.file-preview__markdown :deep(*) {
  max-width: 100%;
}

.file-preview__markdown :deep(h1),
.file-preview__markdown :deep(h2),
.file-preview__markdown :deep(h3),
.file-preview__markdown :deep(h4),
.file-preview__markdown :deep(h5),
.file-preview__markdown :deep(h6) {
  margin: 0 0 14px;
  color: var(--text-main);
  line-height: 1.35;
}

.file-preview__markdown :deep(p),
.file-preview__markdown :deep(ul),
.file-preview__markdown :deep(ol),
.file-preview__markdown :deep(blockquote),
.file-preview__markdown :deep(pre),
.file-preview__markdown :deep(table) {
  margin: 0 0 14px;
}

.file-preview__markdown :deep(ul),
.file-preview__markdown :deep(ol) {
  padding-left: 20px;
}

.file-preview__markdown :deep(code) {
  padding: 2px 6px;
  border-radius: 6px;
  background: #243447;
  color: #f8fafc;
  font-family: "JetBrains Mono", "IBM Plex Mono", monospace;
  font-size: 0.92em;
}

.file-preview__markdown :deep(pre) {
  overflow: auto;
  padding: 16px 18px;
  border-radius: 0 0 14px 14px;
  background: #0f172a;
  border: 1px solid #1e293b;
  border-top: none;
}

.file-preview__markdown :deep(pre code) {
  padding: 0;
  background: transparent;
  color: #e5eef9;
}

.file-preview__markdown :deep(.markdown-code) {
  margin: 0 0 14px;
}

.file-preview__markdown :deep(.markdown-code__header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid #1e293b;
  border-bottom: none;
  border-radius: 14px 14px 0 0;
  background: #162235;
  color: #9fb3c8;
  font-size: 12px;
  text-transform: lowercase;
}

.file-preview__markdown :deep(.markdown-code__copy) {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #334155;
  border-radius: 999px;
  background: #0f1b2d;
  color: #e2e8f0;
  font-size: 12px;
  cursor: pointer;
}

.file-preview__markdown :deep(.markdown-code__copy:hover) {
  background: #162235;
}

.file-preview__markdown :deep(.hljs) {
  background: transparent;
  color: #e5eef9;
}

.file-preview__markdown :deep(blockquote) {
  padding-left: 14px;
  border-left: 3px solid color-mix(in srgb, var(--accent) 28%, var(--border) 72%);
  color: var(--text-soft);
}

.file-preview__markdown :deep(a) {
  color: var(--accent);
  text-decoration: none;
}

.file-preview__markdown :deep(table) {
  width: 100%;
  border-collapse: collapse;
}

.file-preview__markdown :deep(th),
.file-preview__markdown :deep(td) {
  padding: 10px 12px;
  border: 1px solid var(--border);
  text-align: left;
}

.file-preview__placeholder {
  min-height: min(40dvh, 360px);
  display: grid;
  place-items: center;
  padding: 24px;
  border: 1px dashed color-mix(in srgb, var(--border) 82%, transparent);
  border-radius: 22px;
  color: var(--text-soft);
  background: color-mix(in srgb, var(--bg-panel) 82%, transparent);
  text-align: center;
}

@media (max-width: 900px) {
  .file-preview {
    padding: 14px;
  }

  .file-preview__panel {
    max-height: 92vh;
  }

  .file-preview__header {
    flex-direction: column;
    align-items: stretch;
  }

  .file-preview__actions {
    justify-content: flex-end;
    flex-wrap: wrap;
  }
}

@media (max-height: 900px) {
  .file-preview {
    padding: 10px;
  }

  .file-preview__panel {
    max-height: calc(100dvh - 20px);
    border-radius: 22px;
  }

  .file-preview__header {
    padding: 14px 16px;
  }

  .file-preview__body {
    padding: 16px;
  }

  .file-preview__image,
  .file-preview__video {
    max-height: min(calc(100dvh - 180px), 560px);
  }

  .file-preview__office-wrap,
  .file-preview__office,
  .file-preview__text-wrap {
    min-height: min(46dvh, 420px);
    max-height: min(calc(100dvh - 190px), 520px);
  }
}

@media (max-height: 760px) {
  .file-preview__header {
    flex-direction: column;
    align-items: stretch;
  }

  .file-preview__actions {
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  .file-preview__action,
  .file-preview__close {
    height: 34px;
    font-size: 12px;
  }
}
</style>
