/**
 * 运动恢复目录灌库脚本（动作库 + 9 个计划 + 阶段 / 方向禁忌 / 逐动作明细）
 *
 *   cd apps/api && npx tsx prisma/seed-rehab.ts
 *   或  npm run db:seed:rehab
 *
 * 数据来源：prisma/content/rehab-catalog.json（由 build-catalog.ts 从已审定双语 CSV 生成）。
 *
 * 清数据范围（已与用户确认）：保留用户账号，删他们的计划 / 打卡。
 *   先删 UserPlan（级联带走 UserPlanExercise/调查/ROM/RecoveryLevel），
 *   再显式清 UserCheckin/DailyCheckin（含 userPlanId=null 的遗留行，否则 RESTRICT 挡住删 Exercise），
 *   再删 RehabTemplate（级联带走 模板动作/阶段/禁忌/描述），最后删 Exercise。
 *   不动 User，不动 AiCoach 配置 / 会话（结尾按 nameZh 重新关联 AI 配置）。
 *
 * 幂等：重跑 = 先清后灌，结果一致。Exercise.id 直接用动作可读 id（如 quad_set）。
 */
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const prisma = new PrismaClient()
const HERE = dirname(fileURLToPath(import.meta.url))

interface Catalog {
  exercises: any[]
  plans: any[]
}

async function main() {
  const catalog: Catalog = JSON.parse(readFileSync(join(HERE, 'content', 'rehab-catalog.json'), 'utf8'))
  console.log(`🌱 灌库开始：动作 ${catalog.exercises.length} · 计划 ${catalog.plans.length}\n`)

  // 0. 清点（破坏前留痕）
  const before = {
    users: await prisma.user.count(),
    userPlans: await prisma.userPlan.count(),
    userCheckins: await prisma.userCheckin.count(),
    exercises: await prisma.exercise.count(),
    templates: await prisma.rehabTemplate.count(),
  }
  console.log('清理前：', JSON.stringify(before))

  // 1. 清旧（保留账号）
  console.log('清理用户计划 / 打卡 与旧目录…')
  await prisma.$transaction([
    prisma.userPlan.deleteMany({}), // 级联：UserPlanExercise / 调查 / ROM / RecoveryLevel / (plan 内)Checkin
    prisma.userCheckin.deleteMany({}), // 遗留 userPlanId=null 的打卡（RESTRICT 引用 Exercise）
    prisma.dailyCheckin.deleteMany({}),
    prisma.rehabTemplateExercise.deleteMany({}),
    prisma.rehabTemplateDescription.deleteMany({}),
    prisma.rehabTemplate.deleteMany({}), // 级联：禁忌 / 阶段（新表）
    prisma.exercise.deleteMany({}),
  ])
  const afterUsers = await prisma.user.count()
  console.log(`  旧目录已清；用户账号保留 ${afterUsers} 个（清理前 ${before.users}）`)
  if (afterUsers !== before.users) throw new Error('❌ 用户账号数量发生变化，已中止！')

  // 2. 灌动作库（id 直接用可读 id）
  await prisma.exercise.createMany({
    data: catalog.exercises.map((e) => ({
      id: e.id,
      nameZh: e.nameZh, nameEn: e.nameEn,
      type: e.type,
      descriptionZh: e.descriptionZh, descriptionEn: e.descriptionEn,
      precautionZh: e.precautionZh, precautionEn: e.precautionEn,
      bodyPart: e.bodyPart,
      workingMuscleZh: e.workingMuscleZh, workingMuscleEn: e.workingMuscleEn,
      postureZh: e.postureZh, postureEn: e.postureEn,
      lottieUrl: e.lottieUrl, mediaUrl: e.mediaUrl,
      isActive: true,
    })),
  })
  console.log(`  动作库已灌：${catalog.exercises.length} 个`)

  // 3. 灌计划（模板 + 禁忌 + 阶段 + 逐动作明细）
  let teTotal = 0
  for (const p of catalog.plans) {
    const tpl = await prisma.rehabTemplate.create({
      data: {
        id: p.id, // 稳定可读 ID（= 计划 id，如 acl-reconstruction），重灌/上线不变
        nameZh: p.nameZh, nameEn: p.nameEn,
        descriptionZh: p.variantLabelZh, descriptionEn: p.variantLabelEn,
        totalWeeks: p.totalWeeks,
        rehabType: p.rehabType,
        bodyPart: p.bodyPart,
        variantGroup: p.variantGroup,
        variantLabelZh: p.variantLabelZh, variantLabelEn: p.variantLabelEn,
        disclaimerZh: p.disclaimerZh, disclaimerEn: p.disclaimerEn,
        sourceRef: p.sourceRef,
        verified: p.verified,
        isActive: p.isActive,
        contraindications: { create: p.contraindications },
      },
    })

    for (const ph of p.phases) {
      const phase = await prisma.rehabTemplatePhase.create({
        data: {
          templateId: tpl.id,
          sortOrder: ph.sortOrder,
          nameZh: ph.nameZh, nameEn: ph.nameEn,
          weekLabel: ph.weekLabel,
          startWeek: ph.startWeek, endWeek: ph.endWeek,
          goalsZh: ph.goalsZh, goalsEn: ph.goalsEn,
          precautionZh: ph.precautionZh, precautionEn: ph.precautionEn,
          progressionZh: ph.progressionZh, progressionEn: ph.progressionEn,
        },
      })
      if (ph.exercises.length) {
        await prisma.rehabTemplateExercise.createMany({
          data: ph.exercises.map((te: any) => ({
            templateId: tpl.id,
            phaseId: phase.id,
            exerciseId: te.exerciseId,
            sortOrder: te.sortOrder,
            startWeek: te.startWeek, endWeek: te.endWeek,
            dailyFrequencyZh: te.dailyFrequencyZh, dailyFrequencyEn: te.dailyFrequencyEn,
            setsRepsZh: te.setsRepsZh, setsRepsEn: te.setsRepsEn,
            holdZh: te.holdZh, holdEn: te.holdEn,
            romTargetZh: te.romTargetZh, romTargetEn: te.romTargetEn,
            rangeLimitZh: te.rangeLimitZh, rangeLimitEn: te.rangeLimitEn,
            compensationZh: te.compensationZh, compensationEn: te.compensationEn,
            aiEvaluable: te.aiEvaluable, aiTargetAngle: te.aiTargetAngle,
            aiAngleDirection: te.aiAngleDirection,
            weeklyFrequency: te.weeklyFrequency,
          })),
        })
        teTotal += ph.exercises.length
      }
    }
    console.log(`  计划「${p.nameZh}」：阶段 ${p.phases.length} · 模板动作 ${p.phases.reduce((a: number, x: any) => a + x.exercises.length, 0)}`)
  }
  console.log(`  计划已灌：${catalog.plans.length} 个 · 模板动作合计 ${teTotal}`)

  // 4. 重新关联 AI 配置（按 nameZh，复用现有 AiCoachExerciseConfig）
  const configs = await prisma.aiCoachExerciseConfig.findMany({ select: { id: true, exerciseNameZh: true } })
  let linked = 0
  for (const c of configs) {
    const r = await prisma.exercise.updateMany({
      where: { nameZh: c.exerciseNameZh, aiCoachConfigId: null },
      data: { aiCoachConfigId: c.id },
    })
    linked += r.count
  }
  console.log(`  AI 配置关联：${linked} 个动作（现有配置 ${configs.length} 条）`)

  console.log('\n✅ 灌库完成')
}

main()
  .catch((e) => { console.error('❌ 灌库失败:', e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
