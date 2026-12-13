<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronDown, ReceiptText } from 'lucide-vue-next'
import { money, receiptTotal, type Person } from '../model'
const props = defineProps<{ person: Person }>()
const emit = defineEmits<{ resize: [height: number] }>()
const panel = ref<HTMLElement>()
let observer: ResizeObserver | undefined
onMounted(() => {
  const element = panel.value
  if (!element) return
  observer = new ResizeObserver(() => emit('resize', element.offsetHeight))
  observer.observe(element)
})
onBeforeUnmount(() => observer?.disconnect())
const expanded = ref(false)
const chosen = computed(() => props.person.gifts.filter(g => g.selected))
const total = computed(() => receiptTotal(props.person.gifts))
const excess = computed(() => total.value - props.person.budget)
</script>
<template>
  <section ref="panel" class="receipt" :class="{ over: excess > 0 }">
    <button class="receipt-head" :aria-expanded="expanded" aria-controls="receipt-items" @click="expanded = !expanded">
      <span class="receipt-icon"><ReceiptText /></span><span class="receipt-name">Чек подарков<small v-if="excess > 0">Сверх бюджета на {{ money(excess) }}</small><small v-else>Выбрано позиций · {{ chosen.length }}</small></span>
      <strong data-testid="receipt-total" aria-live="polite">{{ money(total) }}</strong><ChevronDown class="chevron" :class="{ flipped: expanded }" />
    </button>
    <div v-if="expanded" id="receipt-items" class="receipt-items">
      <ul v-if="chosen.length" aria-label="Выбранные подарки"><li v-for="gift in chosen" :key="gift.id"><span>{{ gift.name }}</span><b>{{ money(gift.price) }}</b></li></ul>
      <p v-else>Отметьте подарки галочками, чтобы собрать чек.</p>
    </div>
  </section>
</template>
