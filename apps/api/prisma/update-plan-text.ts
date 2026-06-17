/**
 * 非破坏性更新：只把计划级「禁忌 / 阶段目标·注意·进阶」文案刷成 rehab-catalog.json 的最新值。
 * 不动 Exercise / RehabTemplateExercise / UserPlan / 打卡 —— 仅 update 文本字段。
 * 幂等，可重复跑。用于去医疗化文案改写后同步现有库。
 */
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()
// 从 apps/api 目录运行（cwd）
const catalog = JSON.parse(readFileSync('prisma/content/rehab-catalog.json', 'utf8'))

async function main() {
  let contraUpdated = 0
  let phaseUpdated = 0
  let missing = 0

  for (const p of catalog.plans) {
    const tpl = await prisma.rehabTemplate.findUnique({ where: { id: p.id }, select: { id: true } })
    if (!tpl) {
      console.warn(`  ⚠️  模板不存在，跳过：${p.id}`)
      missing++
      continue
    }

    // 1) 禁忌（每模板 1 条，按 templateId 更新）
    const c = p.contraindications[0]
    if (c) {
      const r = await prisma.rehabContraindication.updateMany({
        where: { templateId: p.id },
        data: { movementZh: c.movementZh, movementEn: c.movementEn, noteZh: c.noteZh, noteEn: c.noteEn },
      })
      contraUpdated += r.count
    }

    // 2) 阶段（按 templateId + sortOrder 匹配，更新目标/注意/进阶）
    for (const ph of p.phases) {
      const r = await prisma.rehabTemplatePhase.updateMany({
        where: { templateId: p.id, sortOrder: ph.sortOrder },
        data: {
          nameZh: ph.nameZh, nameEn: ph.nameEn,
          weekLabel: ph.weekLabel ?? null,
          goalsZh: ph.goalsZh, goalsEn: ph.goalsEn,
          precautionZh: ph.precautionZh ?? null, precautionEn: ph.precautionEn ?? null,
          progressionZh: ph.progressionZh ?? null, progressionEn: ph.progressionEn ?? null,
        },
      })
      phaseUpdated += r.count
    }
    console.log(`  ✓ ${p.id}：禁忌 + ${p.phases.length} 阶段`)
  }

  console.log(`\n✅ 完成：禁忌更新 ${contraUpdated} 条 · 阶段更新 ${phaseUpdated} 条 · 缺失模板 ${missing} 个`)
}

main()
  .catch((e) => { console.error('❌ 失败:', e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
