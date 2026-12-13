<script setup lang="ts">
import { ref, watch } from 'vue'
import { Expand, X } from 'lucide-vue-next'
import { readPhoto } from '../photos'

const props = defineProps<{ photoId?: string, blob?: Blob, alt: string }>()
const src = ref('')
const viewer = ref<HTMLDialogElement>()
const expanded = ref(false)
function openPhoto() {
  if (!src.value || !viewer.value) return
  expanded.value = true
  viewer.value.showModal()
}
watch(() => [props.photoId, props.blob] as const, async ([id, blob], _, onCleanup) => {
  let cancelled = false
  let url = ''
  src.value = ''
  viewer.value?.close()
  expanded.value = false
  onCleanup(() => { cancelled = true; if (url) URL.revokeObjectURL(url) })
  try {
    const data = blob ?? (id ? await readPhoto(id) : undefined)
    if (data && !cancelled) {
      url = URL.createObjectURL(data)
      src.value = url
    }
  } catch { /* The rest of the gift remains accessible when storage is unavailable. */ }
}, { immediate: true })
</script>
<template>
  <template v-if="src">
    <button type="button" class="photo-button" :aria-label="'Увеличить — ' + alt" aria-haspopup="dialog" @click="openPhoto">
      <img class="gift-photo" :src="src" :alt="alt" loading="lazy" @error="src = ''">
      <Expand class="expand-icon" aria-hidden="true" />
    </button>
    <Teleport to="body">
      <dialog ref="viewer" class="photo-viewer" :aria-label="alt" @close="expanded = false" @click.self="viewer?.close()">
        <div class="viewer-body">
          <button type="button" class="close-photo" aria-label="Закрыть фото" autofocus @click="viewer?.close()"><X aria-hidden="true" /></button>
          <img v-if="expanded" :src="src" :alt="alt" class="full-photo">
        </div>
      </dialog>
    </Teleport>
  </template>
</template>
<style scoped>
.photo-button { display: block; position: relative; padding: 0; border-radius: 9px; margin-block: 4px 8px; overflow: hidden; cursor: zoom-in }
.gift-photo { display: block; width: 66px; height: 66px; object-fit: cover; background: #ededdf }
.expand-icon { position: absolute; right: 3px; bottom: 3px; width: 18px; height: 18px; padding: 2px; border-radius: 4px; background: #15241bba; color: white; pointer-events: none }
.photo-viewer { border: 0; padding: 0; background: transparent; overflow: visible; max-width: 100%; max-height: 100% }
.photo-viewer::backdrop { background: rgb(16 25 21 / 90%) }
.viewer-body { display: grid; justify-items: end; gap: 6px }
.full-photo { display: block; width: auto; height: auto; max-width: calc(100vw - 24px); max-height: calc(100dvh - 82px); object-fit: contain; border-radius: 8px }
.close-photo { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; color: white; background: #304337 }
</style>
