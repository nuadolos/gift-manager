<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { ArrowLeft, ChevronRight, Gift as GiftIcon, HardDrive, Pencil, Plus, UsersRound, Wallet } from 'lucide-vue-next'
import { money, newId, type Gift, type GiftFields, type Person } from './model'
import { deletePhoto, savePhoto } from './photos'
import { readPeople, storageKey, writePeople } from './storage'
import ModalShell from './components/ModalShell.vue'
import PersonForm from './components/PersonForm.vue'
import GiftForm from './components/GiftForm.vue'
import GiftList from './components/GiftList.vue'
import Receipt from './components/Receipt.vue'
import GiftArt from './components/GiftArt.vue'

type Editor = { kind: 'person' | 'gift', personId?: string, giftId?: string, deleting?: boolean }
const people = ref<Person[]>([])
const activeId = ref('')
const mobileDetail = ref(false)
const receiptHeight = ref(92)
const editor = ref<Editor>()
const importing = ref(false)
const savingGift = ref(false)
const photoError = ref('')
const retiredPhotos = new Set<string>()
const notice = ref('')
let unsaved = false
let unreadable = false

function refresh() {
  try {
    people.value = readPeople(window.localStorage)
    unreadable = false
    notice.value = ''
    if (!people.value.some(p => p.id === activeId.value)) {
      activeId.value = people.value[0]?.id ?? ''
      mobileDetail.value = false
    }
  } catch {
    unreadable = true
    notice.value = 'Не удалось прочитать список. Изменения доступны только в этой вкладке.'
  }
}
refresh()
function handleStorage(event: StorageEvent) {
  if (!unsaved && (event.key === storageKey || event.key === null)) refresh()
}
onMounted(() => window.addEventListener('storage', handleStorage))
onBeforeUnmount(() => window.removeEventListener('storage', handleStorage))

const active = computed(() => people.value.find(p => p.id === activeId.value))
const editingPerson = computed(() => people.value.find(p => p.id === editor.value?.personId))
const editingGift = computed(() => editingPerson.value?.gifts.find(g => g.id === editor.value?.giftId))
const editorTitle = computed(() => {
  if (importing.value) return 'Из скриншотов'
  if (editor.value?.deleting) return editor.value.kind === 'person' ? 'Удалить человека?' : 'Удалить идею?'
  if (editor.value?.kind === 'person') return editor.value.personId ? 'Изменить человека' : 'Добавить человека'
  return editor.value?.giftId ? 'Изменить идею' : 'Добавить идею'
})

function change(update: (list: Person[]) => void) {
  if (!unsaved && !unreadable) refresh()
  update(people.value)
  unsaved = true
  if (unreadable) return
  try {
    writePeople(window.localStorage, people.value)
    unsaved = false
    notice.value = ''
    for (const id of retiredPhotos) {
      retiredPhotos.delete(id)
      void deletePhoto(id).catch(() => retiredPhotos.add(id))
    }
  } catch {
    notice.value = 'Не удалось сохранить изменения. Они доступны в этой вкладке до её закрытия.'
  }
}
function openPerson(id: string) {
  activeId.value = id
  mobileDetail.value = true
}
function editGift(gift?: Gift) {
  importing.value = false
  photoError.value = ''
  editor.value = { kind: 'gift', personId: activeId.value, giftId: gift?.id }
}
function closeEditor() {
  if (savingGift.value) return
  if (importing.value) importing.value = false
  else editor.value = undefined
}
function savePerson(name: string, budget: number) {
  const existingId = editor.value?.personId
  const id = existingId ?? newId()
  change(list => {
    const p = list.find(p => p.id === id)
    if (p) Object.assign(p, { name, budget })
    else if (!existingId) list.push({ id, name, budget, gifts: [] })
  })
  if (people.value.some(p => p.id === id)) openPerson(id)
  editor.value = undefined
}
async function saveGift(fields: GiftFields, photo?: Blob | null) {
  if (savingGift.value) return
  const { personId, giftId } = editor.value!
  savingGift.value = true
  photoError.value = ''
  try {
    const newPhotoId = photo ? await savePhoto(photo) : undefined
    change(list => {
      const person = list.find(p => p.id === personId)
      const existing = person?.gifts.find(g => g.id === giftId)
      if (!person || (giftId && !existing)) {
        if (newPhotoId) retiredPhotos.add(newPhotoId)
        return
      }
      const gift: Gift = existing ?? { ...fields, id: newId(), selected: false }
      Object.assign(gift, fields)
      if (photo !== undefined) {
        if (gift.photoId) retiredPhotos.add(gift.photoId)
        gift.photoId = newPhotoId
      }
      if (!existing) person.gifts.push(gift)
    })
    editor.value = undefined
  } catch {
    photoError.value = 'Не удалось сохранить фото. Попробуйте ещё раз или уберите фото и сохраните подарок.'
  } finally { savingGift.value = false }
}
function updateGift(id: string, fields: Partial<Pick<Gift, 'selected' | 'status'>>) {
  const personId = activeId.value
  change(list => {
    const gift = list.find(p => p.id === personId)?.gifts.find(g => g.id === id)
    if (gift) Object.assign(gift, fields)
  })
}
function remove() {
  const { kind, personId, giftId } = editor.value!
  change(list => {
    const index = list.findIndex(p => p.id === personId)
    if (index < 0) return
    for (const gift of list[index].gifts) {
      if ((kind === 'person' || gift.id === giftId) && gift.photoId) retiredPhotos.add(gift.photoId)
    }
    if (kind === 'gift') list[index].gifts = list[index].gifts.filter(g => g.id !== giftId)
    else list.splice(index, 1)
  })
  if (kind === 'person') {
    activeId.value = people.value[0]?.id ?? ''
    mobileDetail.value = false
  }
  editor.value = undefined
}
</script>

<template>
  <header class="masthead">
    <div class="frame bar">
      <button class="brand" aria-label="Дари — к списку людей" @click="mobileDetail = false"><span class="brand-mark"><GiftIcon /></span>Дари<span class="brand-dot">.</span></button>
      <span class="device"><HardDrive /> На этом устройстве</span>
    </div>
  </header>
  <main class="frame dashboard" :class="{ 'on-detail': mobileDetail && active, empty: !people.length }">
    <header class="page-title"><h1>Мои подарки</h1></header>
    <p v-if="notice" role="alert" class="notice">{{ notice }}</p>
    <div class="workspace">
      <aside class="people-panel">
        <div class="row"><h2><UsersRound /> Люди</h2><span class="count">{{ people.length }}</span></div>
        <ul v-if="people.length" class="people-list">
          <li v-for="(p, i) in people" :key="p.id">
            <button :class="{ current: p.id === activeId }" :aria-label="'Открыть ' + p.name" @click="openPerson(p.id)">
              <span class="avatar" :data-tone="i % 3">{{ p.name.slice(0, 1).toLocaleUpperCase('ru') }}</span>
              <span class="person-summary"><b>{{ p.name }}</b><small>{{ money(p.budget) }}</small></span><ChevronRight />
            </button>
          </li>
        </ul>
        <p v-else class="muted people-empty">Список пока пуст</p>
        <button class="add-person" @click="editor = { kind: 'person' }"><Plus />Добавить человека</button>
      </aside>

      <section v-if="!people.length" class="welcome">
        <GiftArt />
        <h2>Для кого подарок?</h2>
        <p>Добавьте человека, чтобы собрать идеи<br class="wide-break"> и выбрать подарки в пределах бюджета.</p>
        <button class="primary" @click="editor = { kind: 'person' }"><Plus />Добавить человека</button>
      </section>

      <div v-if="active" class="detail" :style="{ '--receipt-height': receiptHeight + 'px' }">
        <button class="back" @click="mobileDetail = false"><ArrowLeft />Все люди</button>
        <header class="person-cover">
          <div class="cover-content"><h2>{{ active.name }}</h2><span class="budget"><Wallet />Бюджет <b>{{ money(active.budget) }}</b></span></div>
          <button class="icon" aria-label="Изменить человека" @click="editor = { kind: 'person', personId: active.id }"><Pencil /></button>
        </header>
        <GiftList :gifts="active.gifts" @add="editGift()" @edit="editGift" @toggle="g => updateGift(g.id, { selected: !g.selected })" @status="(g, s) => updateGift(g.id, { status: s })" />
        <Receipt :key="active.id" :person="active" @resize="receiptHeight = $event" />
      </div>
    </div>
  </main>

  <ModalShell v-if="editor" :title="editorTitle" @close="closeEditor">
    <template v-if="editor.deleting">
      <p class="confirm-text">{{ editor.kind === 'person' ? '«' + (editingPerson?.name ?? '') + '» и все идеи для этого человека будут удалены.' : 'Идея «' + (editingGift?.name ?? '') + '» будет удалена из списка и чека.' }}</p>
      <div class="form-actions"><button class="secondary" autofocus @click="editor = undefined">Отмена</button><button class="destructive" @click="remove">Подтвердить удаление</button></div>
    </template>
    <PersonForm v-else-if="editor.kind === 'person'" :person="editingPerson" @save="savePerson" @remove="editor.deleting = true" />
    <GiftForm v-else :gift="editingGift" :importing="importing" :saving="savingGift" :save-error="photoError"
      @importing="importing = $event" @save="saveGift" @remove="editor.deleting = true" />
  </ModalShell>
</template>
