<script setup lang="ts">
import { computed, ref } from 'vue'
import { exportHandoff } from '../core/exports'
import { meta, rowTime } from '../core/workspace'
import { useWorkspace, workspace } from '../store'
import { slotLabels } from '../domain/retest'
import ResultPanel from '../components/ResultPanel.vue'
import SectionHead from '../components/SectionHead.vue'

const app = useWorkspace()
const selected = ref('')
const note = ref('')
const error = ref('')
const run = computed(() => app.state.runs.find(row => row.id === selected.value) ?? app.state.runs[0])
const signed = computed(() => app.state.handoffs.find(item => item.runId === run.value?.id))
const sheet = computed(() => signed.value?.sheet)
const currentEntries = computed(() => sheet.value?.entries.filter(entry => entry.slot === 'current') ?? [])
const nextEntries = computed(() => sheet.value?.entries.filter(entry => entry.slot === 'next') ?? [])
function choose(id: string) {
  selected.value = id
  note.value = ''
  error.value = ''
}
</script>

<template>
  <main>
    <SectionHead :title="meta.modules[3]" hint="检查输入快照和演算结论，签发并导出交接凭证。" />
    <div v-if="run" class="work-grid">
      <div class="result-stack">
        <section class="panel"><h2>演算历史</h2><div class="run-list">
          <button v-for="row in app.state.runs" :key="row.id" class="run-choice" :aria-pressed="run.id === row.id" @click="choose(row.id)">
            <strong>{{ row.scenario }}</strong><small>{{ rowTime(row.at) }} · {{ row.inputs.length }} 条输入</small>
          </button>
        </div></section>
        <section class="panel">
          <div class="actions"><h2>交接凭证</h2><StatusPill :tone="signed ? 'good' : 'neutral'">{{ signed ? '已签发' : '待签发' }}</StatusPill></div>
          <p v-if="signed" class="signed-note">
            <span class="note-tag">唯一生效机位说明</span>{{ signed.note }}<br /><small>{{ rowTime(signed.at) }}</small>
          </p>
          <label v-else class="field"><span>交接说明</span><textarea v-model="note" rows="3" :disabled="app.state.role !== 'reviewer'" /></label>
          <div class="actions action-row">
            <AppButton v-if="!signed" primary :disabled="app.state.role !== 'reviewer'" @click="error = workspace.sign(run.id, note)">{{ meta.handoff }}</AppButton>
            <AppButton :disabled="!signed || app.state.role === 'reader'" @click="exportHandoff(run, signed)">导出凭证</AppButton>
          </div>
          <p v-if="error" class="feedback" role="alert">{{ error }}</p>
          <p v-if="!signed && app.state.role !== 'reviewer'">请切换到复核员后签发。</p>
        </section>

        <section v-if="sheet" class="panel retest-sheet" data-testid="retest-sheet">
          <div class="actions">
            <h2>复拍单</h2>
            <StatusPill tone="good">{{ sheet.currentNeedsRetest }} 对待复拍 · 沿用「{{ sheet.scenario }}」选样与判读</StatusPill>
          </div>
          <p class="sheet-summary">
            原演算待复拍 <strong>{{ sheet.baselineNeedsRetest }} / {{ sheet.baselineCount }}</strong> 对（原演算结论保留不改）；
            以签发前已保存的读数按同一判读条件复核，当前待复拍 <strong>{{ sheet.currentNeedsRetest }}</strong> 对。
            今日只剩一次拍摄容量，按"先保今日全班比较、再保下节示范"安排两个时段。
          </p>

          <div class="retest-group">
            <h3><StatusPill tone="warn">{{ slotLabels.current }}</StatusPill> 东门/西门机位即刻可拍</h3>
            <article v-for="entry in currentEntries" :key="entry.itemId" class="retest-entry" data-slot="current">
              <div class="actions"><strong>{{ entry.name }}</strong><small>{{ entry.group }} · {{ entry.itemId }}</small></div>
              <p>{{ entry.reason }}</p>
              <p class="rationale">安排理由：{{ entry.rationale }}</p>
              <p class="reading">签发前已保存读数（释放/第一跳/第二跳）：{{ entry.reading.release }} / {{ entry.reading.first }} / {{ entry.reading.second }} cm</p>
            </article>
            <p v-if="!currentEntries.length" class="empty">本时段暂无安排。</p>
          </div>

          <div class="retest-group">
            <h3><StatusPill tone="neutral">{{ slotLabels.next }}</StatusPill> 下节课开课前补拍</h3>
            <article v-for="entry in nextEntries" :key="entry.itemId" class="retest-entry" data-slot="next">
              <div class="actions"><strong>{{ entry.name }}</strong><small>{{ entry.group }} · {{ entry.itemId }}</small></div>
              <p>{{ entry.reason }}</p>
              <p class="rationale">安排理由：{{ entry.rationale }}</p>
              <p class="reading">签发前已保存读数（释放/第一跳/第二跳）：{{ entry.reading.release }} / {{ entry.reading.first }} / {{ entry.reading.second }} cm</p>
            </article>
            <p v-if="!nextEntries.length" class="empty">本时段暂无安排。</p>
          </div>
        </section>
      </div>
      <ResultPanel :result="run.result" />
    </div>
    <section v-else class="empty">暂无结果。<RouterLink class="app-link" to="/workbench">前往{{ meta.modules[2] }}</RouterLink></section>
  </main>
</template>
