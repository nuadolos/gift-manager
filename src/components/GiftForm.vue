<script setup lang="ts">
import { defineAsyncComponent, ref, shallowRef } from 'vue'
import { ScanLine, Trash2 } from 'lucide-vue-next'
import { parseMoney, inputMoney, webLink, statuses, type Gift, type GiftFields, type Status } from '../model'
import type { ImportFields } from '../screenshot'
import GiftPhoto from './GiftPhoto.vue'
const ScreenshotImport = defineAsyncComponent(() => import('./ScreenshotImport.vue'))
const props = defineProps<{ gift?: Gift, saving: boolean, saveError: string, importing: boolean }>()
const emit = defineEmits<{ save: [fields: GiftFields, photo?: Blob | null], remove: [], importing: [active: boolean] }>()
const name = ref(props.gift?.name ?? '')
const price = ref(props.gift ? inputMoney(props.gift.price) : '')
const links = ref(props.gift?.urls.join('\n') ?? '')
const status = ref<Status>(props.gift?.status ?? statuses[0])
const error = ref('')
const photo = shallowRef<Blob | null>()
function toggleImport(value: boolean) {
  emit('importing', value)
}
function applyImport(fields: ImportFields) {
  if (fields.name !== undefined) name.value = fields.name
  if (fields.price !== undefined) price.value = fields.price
  if (fields.photo) photo.value = fields.photo
  error.value = ''
  toggleImport(false)
}
function submit() {
  const cents = parseMoney(price.value)
  const urls = links.value.split(/\n/).map(s => s.trim()).filter(Boolean)
  if (!name.value.trim()) { error.value = 'Введите название идеи.'; return }
  if (cents === null) { error.value = 'Введите цену в рублях с точностью до копейки.'; return }
  if (!urls.every(webLink)) { error.value = 'Каждая ссылка должна начинаться с http:// или https:// и вести на сайт.'; return }
  emit('save', { name: name.value.trim(), price: cents, urls: [...new Set(urls)], status: status.value }, photo.value)
}
</script>
<template>
  <ScreenshotImport v-if="importing" @apply="applyImport" @cancel="toggleImport(false)" />
  <form v-else @submit.prevent="submit">
    <fieldset :disabled="saving" class="gift-fields">
      <button class="secondary" type="button" @click="toggleImport(true)"><ScanLine />Из скриншотов</button>
      <div v-if="photo || (photo === undefined && gift?.photoId)" class="photo-preview">
        <GiftPhoto :blob="photo ?? undefined" :photo-id="gift?.photoId" alt="Фото подарка" />
        <button class="danger-link" type="button" @click="photo = null">Убрать фото</button>
      </div>
      <label>Название<input v-model="name" required autofocus placeholder="Что подарить?"></label>
      <label>Цена, ₽<input v-model="price" inputmode="decimal" required placeholder="0"></label>
      <label>Ссылки<textarea v-model="links" rows="2" placeholder="По одной ссылке на строку" /></label>
      <label>Статус<select v-model="status"><option v-for="s in statuses" :key="s">{{ s }}</option></select></label>
      <p v-if="error || saveError" role="alert">{{ error || saveError }}</p>
      <footer class="form-actions"><button v-if="gift" type="button" class="danger-link" @click="emit('remove')"><Trash2 /> Удалить</button><button class="primary">Сохранить</button></footer>
    </fieldset>
  </form>
</template>
<style scoped>
.gift-fields { margin:0; border:0; padding:0; min-width:0 }
.photo-preview { display:flex; align-items:center; gap:12px; margin-top:10px }
</style>
