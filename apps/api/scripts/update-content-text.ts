// 把去医疗化 + 英文 polish 应用到现有生产库（非破坏，不清库、不动用户）。
// 对照表 content-text-pairs.json 由 catalog 去医疗化前后 diff 自动生成（精确全值）。
// 机制：对每个「旧值 → 新值」，在相关表的相关文本列上做 updateMany（精确等值匹配）。
// 幂等：改过后旧值不再匹配 → 0 命中，可重复跑。
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const prisma = new PrismaClient()
const PAIRS: { o: string; n: string }[] = JSON.parse(
  readFileSync(path.join(__dirname, 'content-text-pairs.json'), 'utf8')
)

// 各表里可能含这些文本的列（精确等值匹配，不会误伤别的列）
const TARGETS: { model: string; fields: string[] }[] = [
  { model: 'exercise', fields: ['nameZh', 'nameEn', 'descriptionZh', 'descriptionEn', 'precautionZh', 'precautionEn'] },
  { model: 'rehabTemplate', fields: ['nameZh', 'nameEn', 'descriptionZh', 'descriptionEn', 'variantLabelZh', 'variantLabelEn', 'sourceRef'] },
  { model: 'rehabContraindication', fields: ['movementZh', 'movementEn', 'noteZh', 'noteEn'] },
  { model: 'rehabTemplatePhase', fields: ['nameZh', 'nameEn', 'descriptionZh', 'descriptionEn', 'precautionZh', 'precautionEn', 'goalsZh', 'goalsEn', 'progressionZh', 'progressionEn'] },
  { model: 'rehabTemplateExercise', fields: ['setsRepsZh', 'setsRepsEn', 'holdZh', 'holdEn', 'romTargetZh', 'romTargetEn', 'rangeLimitZh', 'rangeLimitEn', 'compensationZh', 'compensationEn', 'aiTargetAngle'] },
]

async function main() {
  let total = 0
  for (const { o, n } of PAIRS) {
    for (const { model, fields } of TARGETS) {
      for (const f of fields) {
        try {
          const r = await (prisma as any)[model].updateMany({ where: { [f]: o }, data: { [f]: n } })
          total += r.count
        } catch {
          // 某些表无该列时 Prisma 会报错；忽略（字段集是超集）
        }
      }
    }
  }
  console.log(`内容去医疗化/polish：更新 ${total} 个字段（共 ${PAIRS.length} 对；已是新值则跳过，幂等）`)
}

main()
  .catch((e) => { console.error('❌ 内容更新失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
