<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { chart, enhance } from '@pixel-commons/core';
import '@pixel-commons/core/style.css';

const weeks = [[12, null, 0], [4, 0, 9]];
const labels = ['월', '화', '수'];
const root = ref(null);
const host = ref(null);
const week = ref(0);
const dark = ref(false);
const summary = computed(() => weeks[week.value]
  .map((v, i) => labels[i] + ' ' + (v === null ? '미수집' : v + '건')).join(', '));
let graph;
let dispose;

onMounted(() => {
  dispose = enhance(root.value);
  graph = chart(host.value, { type: 'bar', title: '주간 처리량', unit: '건', labels, values: weeks[week.value] });
});
watch(week, current => graph?.update({ values: weeks[current] }));
onBeforeUnmount(() => { graph?.destroy(); dispose?.(); });
</script>

<template>
  <section ref="root" aria-label="주간 처리량" class="pc-panel"
           data-palette="slate" :data-theme="dark ? 'dark' : 'light'" data-pixel="quiet">
    <h2>주간 처리량</h2>
    <button class="pc-button" type="button" @click="week = 1 - week">{{ week === 0 ? '다음 주 보기' : '첫 주 보기' }}</button>
    <button class="pc-button" type="button" :aria-pressed="dark" @click="dark = !dark">어두운 테마</button>
    <div ref="host"></div>
    <p role="status">{{ week + 1 }}주차 · {{ summary }}</p>
  </section>
</template>
