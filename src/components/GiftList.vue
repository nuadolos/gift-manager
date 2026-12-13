<script setup lang="ts">
import { Check, ExternalLink, Pencil, Plus, Lightbulb } from 'lucide-vue-next'
import { money, statuses, type Gift, type Status } from '../model'
import GiftPhoto from './GiftPhoto.vue'
defineProps<{ gifts: Gift[] }>()
const emit = defineEmits<{ add: [], edit: [gift: Gift], toggle: [gift: Gift], status: [gift: Gift, status: Status] }>()
const hostname = (url: string) => new URL(url).hostname
</script>
<template>
  <section class="ideas">
    <div class="row section-heading"><h2>Идеи подарков</h2><button class="primary" @click="emit('add')"><Plus />Добавить идею</button></div>
    <div v-if="!gifts.length" class="no-ideas"><Lightbulb /><p>Здесь появятся идеи для этого человека</p></div>
    <ul v-else class="gift-list">
      <li v-for="gift in gifts" :key="gift.id" class="gift-row">
        <label class="tick"><input type="checkbox" :aria-label="'В чек: ' + gift.name" :checked="gift.selected" @change="emit('toggle', gift)"><span><Check /></span></label>
        <div class="gift-content"><strong>{{ gift.name }}</strong>
          <GiftPhoto v-if="gift.photoId" :photo-id="gift.photoId" :alt="'Фото: ' + gift.name" />
<div class="links"><a v-for="(url, index) in gift.urls" :key="url" :href="url" :title="url" target="_blank" rel="noopener noreferrer">{{ gift.urls.length > 1 ? (index + 1) + '. ' : '' }}{{ hostname(url) }} <ExternalLink /></a></div>
          <select class="status" :data-status="gift.status" :aria-label="'Статус: ' + gift.name" :value="gift.status" @change="emit('status', gift, ($event.target as HTMLSelectElement).value as Status)"><option v-for="s in statuses" :key="s">{{ s }}</option></select>
        </div>
        <div class="gift-end"><b>{{ money(gift.price) }}</b><button class="icon" :aria-label="'Изменить идею ' + gift.name" @click="emit('edit', gift)"><Pencil /></button></div>
      </li>
    </ul>
  </section>
</template>
