// 把 AI 能力(aiCoachConfigId)收敛到「严格可测」集：
//   非 HIP（UI 不展示 HIP）且在任一模板里 aiEvaluable='yes' 的动作。
// 数据驱动、可复现：从 rehab-catalog.json 计算严格集，其余动作清空 aiCoachConfigId。
// 用法：npx tsx scripts/prune-ai-to-strict.ts（在 apps/api 下跑）
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()
const catalog = JSON.parse(readFileSync('prisma/content/rehab-catalog.json', 'utf8'))

function strictExerciseIds(): Set<string> {
  const bodyPart: Record<string, string> = {}
  for (const e of catalog.exercises) bodyPart[e.id] = (e.bodyPart || '').toUpperCase()
  const rank = (x: string) => (x === 'yes' ? 2 : x === 'partial' ? 1 : 0)
  const best: Record<string, string> = {}
  for (const p of catalog.plans) for (const ph of p.phases) for (const te of ph.exercises) {
    if (best[te.exerciseId] === undefined || rank(te.aiEvaluable) > rank(best[te.exerciseId])) best[te.exerciseId] = te.aiEvaluable
  }
  const ids = new Set<string>()
  for (const [id, v] of Object.entries(best)) {
    if (v === 'yes' && bodyPart[id] !== 'HIP') ids.add(id)
  }
  return ids
}

async function main() {
  const strict = strictExerciseIds()
  // 非严格集的动作：清空 AI 关联
  const cleared = await prisma.exercise.updateMany({
    where: { id: { notIn: [...strict] }, aiCoachConfigId: { not: null } },
    data: { aiCoachConfigId: null },
  })
  const linked = await prisma.exercise.count({ where: { aiCoachConfigId: { not: null } } })
  // 严格集里若有动作没拿到 config（理论上不该发生），告警
  const missing = await prisma.exercise.count({ where: { id: { in: [...strict] }, aiCoachConfigId: null } })
  console.log(`  严格集 ${strict.size} 个 · 清空非严格 ${cleared.count} 个 · 现带AI ${linked} 个` + (missing ? ` · ⚠️ 严格集缺配置 ${missing} 个` : ''))
}

main()
  .catch((e) => { console.error('❌ 裁剪失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
