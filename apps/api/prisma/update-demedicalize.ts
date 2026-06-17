/**
 * 非破坏性去医疗化：对库里用户可见文本字段做字符串替换。
 * 与源文件（动作总表 / 计划-动作明细 / plan-meta）同一套规则，幂等可重复跑。
 * 只 update 文本，不动动作/计划结构、不碰 UserPlan/打卡。
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const RULES: [RegExp, string | ((m: string) => string)][] = [
  [/医生/g, '专业人员'],
  [/医师|大夫|主治医?师?/g, '专业人员'],
  [/MD clearance/g, 'professional clearance'],
  [/Doctor(?='s)/g, 'Professional'],
  [/doctor(?='s)/g, 'professional'],
  [/Doctor/g, 'Professional'],
  [/doctor/g, 'professional'],
  [/，基于公开训练方案整理/g, ''],
  [/ compiled from publicly available training protocols/g, ''],
  [/（住院）/g, ''],
  [/ \(inpatient\)/g, ''],
]

function clean(s: string | null): string | null {
  if (!s) return s
  let out = s
  for (const [re, rep] of RULES) out = out.replace(re, rep as any)
  return out
}

async function updateTable<T extends { id: string }>(
  name: string,
  rows: T[],
  fields: (keyof T)[],
  save: (id: string, data: Record<string, string>) => Promise<unknown>,
) {
  let changed = 0
  for (const r of rows) {
    const data: Record<string, string> = {}
    for (const f of fields) {
      const before = r[f] as unknown as string | null
      const after = clean(before)
      if (after !== before) data[f as string] = after as string
    }
    if (Object.keys(data).length) {
      await save(r.id, data)
      changed++
    }
  }
  console.log(`  ${name}: 更新 ${changed} 行`)
}

async function main() {
  const exercises = await prisma.exercise.findMany({
    select: { id: true, precautionZh: true, precautionEn: true, descriptionZh: true, descriptionEn: true },
  })
  await updateTable('Exercise', exercises as any, ['precautionZh', 'precautionEn', 'descriptionZh', 'descriptionEn'], (id, data) =>
    prisma.exercise.update({ where: { id }, data }),
  )

  const templates = await prisma.rehabTemplate.findMany({
    select: { id: true, disclaimerZh: true, disclaimerEn: true },
  })
  await updateTable('RehabTemplate', templates as any, ['disclaimerZh', 'disclaimerEn'], (id, data) =>
    prisma.rehabTemplate.update({ where: { id }, data }),
  )

  const phases = await prisma.rehabTemplatePhase.findMany({
    select: { id: true, nameZh: true, nameEn: true, goalsZh: true, goalsEn: true, precautionZh: true, precautionEn: true, progressionZh: true, progressionEn: true },
  })
  await updateTable('RehabTemplatePhase', phases as any, ['nameZh', 'nameEn', 'goalsZh', 'goalsEn', 'precautionZh', 'precautionEn', 'progressionZh', 'progressionEn'], (id, data) =>
    prisma.rehabTemplatePhase.update({ where: { id }, data }),
  )

  const contra = await prisma.rehabContraindication.findMany({
    select: { id: true, movementZh: true, movementEn: true, noteZh: true, noteEn: true },
  })
  await updateTable('RehabContraindication', contra as any, ['movementZh', 'movementEn', 'noteZh', 'noteEn'], (id, data) =>
    prisma.rehabContraindication.update({ where: { id }, data }),
  )

  const te = await prisma.rehabTemplateExercise.findMany({
    select: { id: true, romTargetZh: true, romTargetEn: true, rangeLimitZh: true, rangeLimitEn: true, compensationZh: true, compensationEn: true },
  })
  await updateTable('RehabTemplateExercise', te as any, ['romTargetZh', 'romTargetEn', 'rangeLimitZh', 'rangeLimitEn', 'compensationZh', 'compensationEn'], (id, data) =>
    prisma.rehabTemplateExercise.update({ where: { id }, data }),
  )

  console.log('\n✅ DB 去医疗化完成')
}

main()
  .catch((e) => { console.error('❌ 失败:', e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
