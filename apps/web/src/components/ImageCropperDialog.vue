<template>
  <div v-if="visible" class="image-cropper" @click.self="$emit('close')">
    <section class="image-cropper__dialog">
      <div class="image-cropper__header">
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h3>{{ title }}</h3>
          <p v-if="description" class="image-cropper__description">{{ description }}</p>
        </div>
        <button class="image-cropper__close" type="button" aria-label="关闭裁剪弹层" @click="$emit('close')">×</button>
      </div>

      <div class="image-cropper__stage">
        <div
          class="image-cropper__stage-shell"
          :style="stageStyle"
          @pointermove="handlePointerMove"
          @pointerup="stopDragging"
          @pointercancel="stopDragging"
          @pointerleave="stopDragging"
        >
          <img v-if="sourceUrl" :src="sourceUrl" alt="待裁剪图片" class="image-cropper__image" />
          <div class="image-cropper__overlay"></div>
          <div
            class="image-cropper__cut-frame"
            :style="cutFrameStyle"
            @pointerdown="startDragging"
          >
            <span class="image-cropper__guide image-cropper__guide--horizontal"></span>
            <span class="image-cropper__guide image-cropper__guide--vertical"></span>
            <span class="image-cropper__corner image-cropper__corner--tl"></span>
            <span class="image-cropper__corner image-cropper__corner--tr"></span>
            <span class="image-cropper__corner image-cropper__corner--bl"></span>
            <span class="image-cropper__corner image-cropper__corner--br"></span>
          </div>
        </div>
      </div>

      <div v-if="cropStatus !== 'ready'" class="image-cropper__status" :class="`image-cropper__status--${cropStatus}`">
        <el-icon v-if="cropStatus === 'processing'" class="image-cropper__status-icon image-cropper__status-icon--spinning">
          <Loading />
        </el-icon>
        <el-icon v-else-if="cropStatus === 'error'" class="image-cropper__status-icon">
          <CircleCloseFilled />
        </el-icon>
        <span class="image-cropper__status-text">{{ statusText }}</span>
      </div>

      <div v-else class="image-cropper__actions">
        <button class="image-cropper__action image-cropper__action--confirm" type="button" @click="handleConfirm">
          <el-icon><SuccessFilled /></el-icon>
          确认
        </button>
        <button class="image-cropper__action image-cropper__action--cancel" type="button" @click="handleCancel">
          <el-icon><CircleCloseFilled /></el-icon>
          取消
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { CircleCloseFilled, Loading, SuccessFilled } from '@element-plus/icons-vue';
import type { CropRect } from '@/utils/image-crop';
import { cropImageToFile } from '@/utils/image-crop';

interface MutableCropRect {
  x: number;
  y: number;
  size: number;
}

interface DragState {
  pointerId: number;
  startPointerX: number;
  startPointerY: number;
  startRectX: number;
  startRectY: number;
}

const props = withDefaults(
  defineProps<{
    visible: boolean;
    sourceUrl: string;
    fileName: string;
    title?: string;
    eyebrow?: string;
    description?: string;
    outputSize?: number;
    frameSize?: number;
    stageSize?: number;
  }>(),
  {
    title: '调整裁剪范围',
    eyebrow: '图片裁剪',
    description: '',
    outputSize: 256,
    frameSize: 280,
    stageSize: 450,
  },
);

const emit = defineEmits<{
  close: [];
  confirm: [payload: { file: File; previewUrl: string; cropRect: CropRect }];
  error: [message: string];
}>();

const confirming = defineModel<boolean>('confirming', { default: false });
const cropStatus = ref<'idle' | 'processing' | 'ready' | 'error'>('idle');
const cropTimer = ref<number | null>(null);
const stagedFile = ref<File | null>(null);
const stagedPreviewUrl = ref('');

const cropRect = reactive<MutableCropRect>({
  x: 0,
  y: 0,
  size: props.frameSize,
});

const dragState = ref<DragState | null>(null);

const stageStyle = computed(() => ({
  width: `${props.stageSize}px`,
  height: `${props.stageSize}px`,
}));

const cutFrameStyle = computed(() => ({
  width: `${cropRect.size}px`,
  height: `${cropRect.size}px`,
  transform: `translate(${cropRect.x}px, ${cropRect.y}px)`,
}));

const statusText = computed(() => {
  if (cropStatus.value === 'processing') {
    return '正在更新裁剪区域';
  }
  if (cropStatus.value === 'error') {
    return '裁剪失败，请重新选择图片';
  }
  return '拖动裁剪框调整截图区域';
});

function clearStagedResult(): void {
  if (stagedPreviewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(stagedPreviewUrl.value);
  }
  stagedPreviewUrl.value = '';
  stagedFile.value = null;
}

function getCenteredPosition(): { x: number; y: number } {
  const offset = (props.stageSize - cropRect.size) / 2;
  return { x: offset, y: offset };
}

function resetCropRect(): void {
  const { x, y } = getCenteredPosition();
  cropRect.x = x;
  cropRect.y = y;
}

function clampPosition(nextX: number, nextY: number): { x: number; y: number } {
  const max = props.stageSize - cropRect.size;
  return {
    x: Math.min(Math.max(nextX, 0), max),
    y: Math.min(Math.max(nextY, 0), max),
  };
}

function startDragging(event: PointerEvent): void {
  const target = event.currentTarget as HTMLDivElement | null;
  target?.setPointerCapture(event.pointerId);
  if (cropTimer.value !== null) {
    window.clearTimeout(cropTimer.value);
    cropTimer.value = null;
  }
  clearStagedResult();
  cropStatus.value = 'processing';
  dragState.value = {
    pointerId: event.pointerId,
    startPointerX: event.clientX,
    startPointerY: event.clientY,
    startRectX: cropRect.x,
    startRectY: cropRect.y,
  };
}

function handlePointerMove(event: PointerEvent): void {
  if (!dragState.value || dragState.value.pointerId !== event.pointerId) {
    return;
  }

  const deltaX = event.clientX - dragState.value.startPointerX;
  const deltaY = event.clientY - dragState.value.startPointerY;
  const nextPosition = clampPosition(dragState.value.startRectX + deltaX, dragState.value.startRectY + deltaY);
  cropRect.x = nextPosition.x;
  cropRect.y = nextPosition.y;
}

function stopDragging(event?: PointerEvent): void {
  if (!dragState.value) {
    return;
  }

  if (event && dragState.value.pointerId !== event.pointerId) {
    return;
  }

  dragState.value = null;
  scheduleCrop();
}

function scheduleCrop(delay = 180): void {
  if (!props.sourceUrl) {
    return;
  }
  if (cropTimer.value !== null) {
    window.clearTimeout(cropTimer.value);
  }
  cropTimer.value = window.setTimeout(() => {
    void createPreview();
  }, delay);
}

async function createPreview(): Promise<void> {
  if (!props.sourceUrl) {
    return;
  }

  confirming.value = true;
  cropStatus.value = 'processing';
  try {
    clearStagedResult();
    const file = await cropImageToFile({
      imageSrc: props.sourceUrl,
      fileName: props.fileName,
      cropRect: { ...cropRect },
      stageWidth: props.stageSize,
      stageHeight: props.stageSize,
      outputSize: props.outputSize,
    });
    stagedFile.value = file;
    stagedPreviewUrl.value = URL.createObjectURL(file);
    cropStatus.value = 'ready';
  } catch {
    cropStatus.value = 'error';
    emit('error', '图片裁剪失败，请重新选择图片');
  } finally {
    cropTimer.value = null;
    confirming.value = false;
  }
}



async function handleConfirm(): Promise<void> {
  if (!stagedFile.value || !stagedPreviewUrl.value) {
    await createPreview();
  }

  if (!stagedFile.value || !stagedPreviewUrl.value) {
    return;
  }

  emit('confirm', {
    file: stagedFile.value,
    previewUrl: stagedPreviewUrl.value,
    cropRect: { ...cropRect },
  });
  stagedFile.value = null;
  stagedPreviewUrl.value = '';
}

function handleCancel(): void {
  clearStagedResult();
  resetCropRect();
  cropStatus.value = 'idle';
}

watch(
  () => [props.visible, props.frameSize] as const,
  ([visible]) => {
    if (visible) {
      cropRect.size = props.frameSize;
      resetCropRect();
      clearStagedResult();
      cropStatus.value = 'idle';
    } else if (cropTimer.value !== null) {
      window.clearTimeout(cropTimer.value);
      cropTimer.value = null;
      cropStatus.value = 'idle';
      clearStagedResult();
    }
  },
  { immediate: true },
);
</script>

<style scoped>
.image-cropper {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(12px);
}

.image-cropper__dialog {
  width: min(620px, 100%);
  height: min(680px, 100%);
  padding: 24px;
  border-radius: 24px;
  background: var(--bg-panel);
  box-shadow: 0 24px 80px rgba(15, 23, 42, 0.25);
}

.image-cropper__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.image-cropper__header h3 {
  margin: 8px 0 0;
  font-size: 24px;
}

.image-cropper__close {
  width: 30px;
  height: 30px;
  border: 1px solid rgba(220, 38, 38, 0.28);
  border-radius: 999px;
  background: rgba(220, 38, 38, 0.5);
  color: #fff;
  font-size: 22px;
  line-height: 1;
}

.image-cropper__description {
  margin: 8px 0 0;
  color: var(--text-soft);
  font-size: 13px;
}

.image-cropper__stage {
  display: grid;
  place-items: center;
  padding: 24px 0 18px;
}

.image-cropper__stage-shell {
  position: relative;
  overflow: hidden;
  border-radius: 28px;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.12), rgba(15, 23, 42, 0.04)), var(--bg-soft);
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.08);
  touch-action: none;
}

.image-cropper__image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.image-cropper__overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  pointer-events: none;
}

.image-cropper__cut-frame {
  position: absolute;
  top: 0;
  left: 0;
  border: 1px solid rgba(255, 255, 255, 0.92);
  border-radius: 24px;
  box-shadow: 0 0 0 999px rgba(15, 23, 42, 0.18);
  cursor: grab;
  touch-action: none;
}

.image-cropper__cut-frame:active {
  cursor: grabbing;
}

.image-cropper__guide {
  position: absolute;
  opacity: 0.68;
}

.image-cropper__guide--horizontal {
  top: 50%;
  left: 12px;
  right: 12px;
  border-top: 1px dashed rgba(255, 255, 255, 0.9);
  transform: translateY(-50%);
}

.image-cropper__guide--vertical {
  top: 12px;
  bottom: 12px;
  left: 50%;
  border-left: 1px dashed rgba(255, 255, 255, 0.9);
  transform: translateX(-50%);
}

.image-cropper__corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border-color: #fff;
  border-style: solid;
  border-width: 0;
}

.image-cropper__corner--tl {
  top: -1px;
  left: -1px;
  border-top-width: 3px;
  border-left-width: 3px;
  border-top-left-radius: 18px;
}

.image-cropper__corner--tr {
  top: -1px;
  right: -1px;
  border-top-width: 3px;
  border-right-width: 3px;
  border-top-right-radius: 18px;
}

.image-cropper__corner--bl {
  left: -1px;
  bottom: -1px;
  border-bottom-width: 3px;
  border-left-width: 3px;
  border-bottom-left-radius: 18px;
}

.image-cropper__corner--br {
  right: -1px;
  bottom: -1px;
  border-right-width: 3px;
  border-bottom-width: 3px;
  border-bottom-right-radius: 18px;
}

.image-cropper__status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 4px;
  font-size: 13px;
}

.image-cropper__status--idle,
.image-cropper__status--processing {
  color: #9ca3af;
}

.image-cropper__status--done {
  color: #dc2626;
}

.image-cropper__status--error {
  color: #dc2626;
}

.image-cropper__status-icon {
  font-size: 18px;
}

.image-cropper__status-icon--spinning {
  animation: image-cropper-spin 1s linear infinite;
}

.image-cropper__status-text {
  min-width: 9em;
  text-align: center;
}

.image-cropper__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 4px;
}

.image-cropper__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 96px;
  height: 38px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 13px;
}

.image-cropper__action--reset {
  background: #e5e7eb;
  color: #4b5563;
  border-color: #d1d5db;
}

.image-cropper__action--confirm {
  background: #16a34a;
  color: #fff;
}

.image-cropper__action--cancel {
  background: #dc2626;
  color: #fff;
}

@keyframes image-cropper-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .image-cropper__dialog {
    padding: 18px;
  }
}
</style>
