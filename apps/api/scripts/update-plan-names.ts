// 把 9 个计划的标题改成中性名（去手术/医疗术语）。键用当前 nameEn（唯一稳定）。
// 幂等：改过之后旧 nameEn 不再匹配 → no-op，可重复跑。
// 用法：npx tsx scripts/update-plan-names.ts
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 当前 nameEn → { 新中文, 新英文 }
const MAP: Record<string, { zh: string; en: string }> = {
  'ACL Reconstruction Recovery': { zh: '膝部恢复计划', en: 'Knee Recovery' },
  'Rotator Cuff Repair Recovery': { zh: '肩部恢复计划', en: 'Shoulder Recovery' },
  'Bankart / Anterior Instability Repair Recovery': { zh: '肩部稳定恢复计划', en: 'Shoulder Stability Recovery' },
  'Total Hip Arthroplasty Recovery': { zh: '髋部恢复计划', en: 'Hip Recovery' },
  'UCL Reconstruction Recovery': { zh: '肘部恢复计划', en: 'Elbow Recovery' },
  'Wrist Arthroscopy (Debridement / TFCC Repair) Recovery': { zh: '腕部恢复计划', en: 'Wrist Recovery' },
  'ACDF (Anterior Cervical) Recovery': { zh: '颈部恢复计划', en: 'Neck Recovery' },
  'Lumbar Microdiscectomy Recovery': { zh: '腰部恢复计划', en: 'Lower Back Recovery' },
  'Lateral Ankle Stabilization / Broström Recovery': { zh: '踝部恢复计划', en: 'Ankle Recovery' },
}

async function main() {
  let changed = 0
  for (const [oldEn, n] of Object.entries(MAP)) {
    const r = await prisma.rehabTemplate.updateMany({
      where: { nameEn: oldEn },
      data: { nameZh: n.zh, nameEn: n.en },
    })
    if (r.count > 0) {
      changed += r.count
      console.log(`  ✅ ${oldEn} → ${n.zh} / ${n.en} (${r.count})`)
    }
  }
  console.log(`计划名中性化：更新 ${changed} 个（已是新名则跳过）`)
}

main()
  .catch((e) => { console.error('❌ 更新计划名失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
