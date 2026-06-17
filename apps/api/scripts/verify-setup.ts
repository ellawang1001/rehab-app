// 全新库初始化后的自检：数量、两个账号、用户可见字段无医疗术语。
// 用法：npx tsx scripts/verify-setup.ts   （任一项不达标 → 退出码 1）
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()
const catalog = JSON.parse(readFileSync('prisma/content/rehab-catalog.json', 'utf8'))

// 期望的「严格可测」集：非 HIP 且 aiEvaluable='yes'
function strictAiIds(): Set<string> {
  const bp: Record<string, string> = {}
  for (const e of catalog.exercises) bp[e.id] = (e.bodyPart || '').toUpperCase()
  const rank = (x: string) => (x === 'yes' ? 2 : x === 'partial' ? 1 : 0)
  const best: Record<string, string> = {}
  for (const p of catalog.plans) for (const ph of p.phases) for (const te of ph.exercises)
    if (best[te.exerciseId] === undefined || rank(te.aiEvaluable) > rank(best[te.exerciseId])) best[te.exerciseId] = te.aiEvaluable
  const ids = new Set<string>()
  for (const [id, v] of Object.entries(best)) if (v === 'yes' && bp[id] !== 'HIP') ids.add(id)
  return ids
}

const BAD =
  /医生|医师|大夫|主治|医院|诊断|病人|患者|手术|术后|基于公开|doctor|physician|surgeon|hospital|clinic|diagnos|\bpatient\b|post-?op|\bsurgery\b|surgical|publicly available|MD clearance|（住院）|\(inpatient\)/i

async function main() {
  const strict = strictAiIds()
  const [exercises, templates, aiLinked, hipWithAi, strictMissing, admin, review] = await Promise.all([
    prisma.exercise.count(),
    prisma.rehabTemplate.count(),
    prisma.exercise.count({ where: { aiCoachConfigId: { not: null } } }),
    prisma.exercise.count({ where: { aiCoachConfigId: { not: null }, bodyPart: { equals: 'HIP', mode: 'insensitive' } } }),
    prisma.exercise.count({ where: { id: { in: [...strict] }, aiCoachConfigId: null } }),
    prisma.user.findUnique({ where: { email: 'admin@gymlog.cn' }, select: { role: true } }),
    prisma.user.findUnique({ where: { email: 'appreview@gymlog.cn' }, select: { role: true } }),
  ])

  // 用户可见字段医疗术语审计
  const hits: string[] = []
  const scan = (tag: string, o: any, keys: string[]) => {
    for (const k of keys) { const v = o[k]; if (v && BAD.test(v)) hits.push(`${tag}.${k}: 「${v.match(BAD)[0]}」`) }
  }
  for (const e of await prisma.exercise.findMany({ select: { id: true, precautionZh: true, precautionEn: true, descriptionZh: true, descriptionEn: true } }))
    scan(`EX ${e.id}`, e, ['precautionZh', 'precautionEn', 'descriptionZh', 'descriptionEn'])
  for (const t of await prisma.rehabTemplate.findMany({ select: { id: true, disclaimerZh: true, disclaimerEn: true } }))
    scan(`TPL ${t.id}`, t, ['disclaimerZh', 'disclaimerEn'])
  for (const ph of await prisma.rehabTemplatePhase.findMany())
    scan(`PH ${ph.templateId}`, ph, ['nameZh', 'nameEn', 'goalsZh', 'goalsEn', 'precautionZh', 'precautionEn', 'progressionZh', 'progressionEn'])
  for (const c of await prisma.rehabContraindication.findMany())
    scan(`CT ${c.templateId}`, c, ['movementZh', 'movementEn', 'noteZh', 'noteEn'])
  for (const te of await prisma.rehabTemplateExercise.findMany({ select: { id: true, romTargetZh: true, romTargetEn: true, rangeLimitZh: true, rangeLimitEn: true, compensationZh: true, compensationEn: true } }))
    scan(`TE ${te.id}`, te, ['romTargetZh', 'romTargetEn', 'rangeLimitZh', 'rangeLimitEn', 'compensationZh', 'compensationEn'])

  const checks = [
    ['动作 = 68', exercises === 68, exercises],
    ['计划 = 9', templates === 9, templates],
    [`带 AI 的动作 = 严格集(${strict.size})`, aiLinked === strict.size, aiLinked],
    ['严格集动作都已配 AI', strictMissing === 0, `缺 ${strictMissing}`],
    ['HIP 动作不带 AI(UI 隐藏)', hipWithAi === 0, hipWithAi],
    ['admin@gymlog.cn = ADMIN', admin?.role === 'ADMIN', admin?.role ?? '缺失'],
    ['appreview@gymlog.cn = USER', review?.role === 'USER', review?.role ?? '缺失'],
    ['医疗术语残留 = 0', hits.length === 0, hits.length],
  ] as const

  console.log('\n=== 全新库自检 ===')
  let ok = true
  for (const [label, pass, val] of checks) {
    console.log(`  ${pass ? '✅' : '❌'} ${label}  (实际: ${val})`)
    if (!pass) ok = false
  }
  if (hits.length) { console.log('  残留:'); hits.slice(0, 10).forEach((h) => console.log('    ' + h)) }
  console.log(ok ? '\n✅ 全部通过' : '\n❌ 有未通过项')
  if (!ok) process.exit(1)
}

main()
  .catch((e) => { console.error('❌ 自检失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
