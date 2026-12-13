<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { Crop, ScanText, Tag } from 'lucide-vue-next'
import type { Worker } from 'tesseract.js'
import { makeGiftPhoto, recognizedPrice, textCrop, type ImportFields, type Region } from '../screenshot'
import { parseMoney } from '../model'
import GiftPhoto from './GiftPhoto.vue'

const emit = defineEmits<{ apply: [fields: ImportFields], cancel: [] }>()
const shots = ref<{ name: string, url: string }[]>([])
const index = ref(0)
const image = ref<HTMLImageElement>()
const ready = ref(false)
const region = ref<Region>()
const name = ref('')
const price = ref('')
const photo = shallowRef<Blob>()
const status = ref('')
const error = ref('')
const busy = ref(false)
let reader: Promise<Worker> | undefined
let closed = false
type Point = { x: number, y: number }
let anchor: Point | undefined
let pointer: number | undefined
let secondTap = false

onBeforeUnmount(() => {
  closed = true
  for (const shot of shots.value) URL.revokeObjectURL(shot.url)
  void reader?.then(worker => worker.terminate()).catch(() => {})
})

function resetRegion() {
  region.value = undefined
  anchor = undefined
  pointer = undefined
  secondTap = false
}
function selectShot(i: number) {
  if (i !== index.value || !ready.value) ready.value = false
  index.value = i
  resetRegion()
  status.value = ''
  error.value = ''
}
function addShots(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (!files.length) return
  const first = shots.value.length
  for (const file of files) shots.value.push({ name: file.name, url: URL.createObjectURL(file) })
  selectShot(first)
  input.value = ''
}
function point(event: PointerEvent): Point {
  const img = image.value!
  const box = img.getBoundingClientRect()
  return {
    x: Math.round(Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * img.naturalWidth),
    y: Math.round(Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)) * img.naturalHeight),
  }
}
function resize(end: Point) {
  if (!anchor) return
  region.value = { x: Math.min(anchor.x, end.x), y: Math.min(anchor.y, end.y),
    width: Math.abs(end.x - anchor.x), height: Math.abs(end.y - anchor.y) }
}
function start(event: PointerEvent) {
  if (!ready.value || busy.value || pointer !== undefined || event.button !== 0) return
  pointer = event.pointerId
  secondTap = !!anchor
  anchor ??= point(event)
  resize(point(event))
  const surface = event.currentTarget as HTMLElement
  surface.setPointerCapture(pointer)
}
function move(event: PointerEvent) {
  if (event.pointerId === pointer) resize(point(event))
}
function finish(event: PointerEvent) {
  if (event.pointerId !== pointer) return
  move(event)
  pointer = undefined
  if (usable.value || secondTap) anchor = undefined
  status.value = usable.value ? '' : 'Коснитесь противоположного угла области.'
}
const usable = computed(() => !!region.value && region.value.width >= 4 && region.value.height >= 4)
const frame = computed(() => {
  const r = region.value, img = image.value
  if (!r || !img?.naturalWidth) return
  return { left: r.x / img.naturalWidth * 100 + '%', top: r.y / img.naturalHeight * 100 + '%',
    width: r.width / img.naturalWidth * 100 + '%', height: r.height / img.naturalHeight * 100 + '%' }
})
async function extract(field: 'name' | 'price' | 'photo') {
  if (!usable.value || !image.value || !region.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (field === 'photo') {
      photo.value = await makeGiftPhoto(image.value, region.value)
      status.value = 'Фото выбрано.'
    } else {
      const area = textCrop(image.value, region.value)
      status.value = 'Подготовка распознавания…'
      const { createReader, readRegion } = await import('../ocr')
      if (closed) return
      reader ??= createReader(message => { if (!closed) status.value = message })
      const text = await readRegion(await reader, area, field)
      if (closed) return
      if (field === 'price') {
        const amount = recognizedPrice(text)
        if (!amount) {
          error.value = 'Выделите только одну цену или введите её вручную.' + (text ? ' Распознано: ' + text : '')
          status.value = ''
          return
        }
        price.value = amount
      } else {
        if (!text) { error.value = 'Текст не найден. Выделите название ещё раз.'; status.value = ''; return }
        name.value = text.replace(/\s+/g, ' ')
      }
      status.value = 'Проверьте распознанный текст.'
    }
  } catch {
    void reader?.then(worker => worker.terminate()).catch(() => {})
    reader = undefined
    error.value = 'Не удалось обработать область. Повторите попытку или заполните поля вручную.'
    status.value = ''
  } finally { busy.value = false }
}
function apply() {
  if (price.value.trim() && parseMoney(price.value) === null) {
    error.value = 'Проверьте цену в рублях.'
    return
  }
  emit('apply', { name: name.value.trim() || undefined, price: price.value.trim() || undefined, photo: photo.value })
}
</script>
<template>
  <section class="importer" aria-label="Импорт из скриншотов">
    <label class="field">Скриншоты одного товара
      <input type="file" accept="image/*" multiple :disabled="busy" @change="addShots">
    </label>
    <template v-if="shots.length">
      <label v-if="shots.length > 1" class="field">Снимок
        <select :value="index" :disabled="busy" @change="selectShot(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="(shot, i) in shots" :key="shot.url" :value="i">{{ i + 1 }} · {{ shot.name }}</option>
        </select>
      </label>
      <p class="hint">Проведите рамку вокруг нужной области или коснитесь двух её противоположных углов.</p>
      <div class="stage">
        <div class="surface" @pointerdown="start" @pointermove="move" @pointerup="finish" @pointercancel="resetRegion">
          <img ref="image" :key="shots[index].url" :src="shots[index].url" alt="Скриншот для выделения" draggable="false"
            @load="ready = true" @error="ready = false; error = 'Не удалось открыть снимок. Попробуйте JPG или PNG.'">
          <span v-if="frame" class="selection" :style="frame"></span>
        </div>
      </div>
      <div class="actions">
        <button type="button" class="secondary" :disabled="!usable || busy" @click="extract('name')"><ScanText />Название</button>
        <button type="button" class="secondary" :disabled="!usable || busy" @click="extract('price')"><Tag />Цена</button>
        <button type="button" class="secondary" :disabled="!usable || busy" @click="extract('photo')"><Crop />Фото</button>
      </div>
      <p v-if="status" role="status" class="hint">{{ status }}</p>
      <label class="field">Название из снимка<input v-model="name" :disabled="busy"></label>
      <label class="field">Цена из снимка, ₽<input v-model="price" inputmode="decimal" :disabled="busy"></label>
      <GiftPhoto v-if="photo" :blob="photo" alt="Вырезанное фото" />
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
    <footer class="form-actions"><button type="button" class="secondary" @click="emit('cancel')">Отмена</button>
      <button type="button" class="primary" :disabled="busy || !(name.trim() || price.trim() || photo)" @click="apply">Применить</button></footer>
  </section>
</template>
<style scoped>
.field { display:grid; gap:5px; font-size:14px; font-weight:600; margin:10px 0 }
.field input, .field select { width:100%; min-width:0; padding:9px; font:inherit; font-size:16px; border:1px solid #bac5b9; border-radius:8px; background:white }
.hint { color:var(--muted); font-size:14px; margin:8px 0 }
.stage { display:flex; justify-content:center; background:#eceee6; border-radius:10px; overflow:hidden }
.surface { position:relative; touch-action:none; user-select:none; cursor:crosshair; max-width:100% }
.surface img { display:block; max-width:100%; max-height:56dvh; pointer-events:none; width:auto; height:auto }
.selection { position:absolute; border:2px solid #27c286; min-width:4px; min-height:4px; box-shadow:0 0 0 1px #173a28; pointer-events:none }
.actions { display:flex; gap:5px; flex-wrap:wrap; margin-top:8px }
.actions button { flex:1; padding-inline:8px }
.actions svg { width:16px }
button:disabled { opacity:.5; cursor:default }
</style>
