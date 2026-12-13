<script setup lang="ts">
import { ref, watch } from 'vue'
import { readPhoto } from '../photos'

const props = defineProps<{ photoId?: string, blob?: Blob, alt: string }>()
const src = ref('')
watch(() => [props.photoId, props.blob] as const, async ([id, blob], _, onCleanup) => {
  let cancelled = false
  let url = ''
  src.value = ''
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
<template><img v-if="src" class="gift-photo" :src="src" :alt="alt" @error="src = ''"></template>
<style scoped>
.gift-photo { display: block; width: 66px; height: 66px; object-fit: cover; border-radius: 9px; margin-block: 4px 8px; background: #ededdf }
</style>
