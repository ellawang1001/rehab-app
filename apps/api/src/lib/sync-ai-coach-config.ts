/**
 * 启动时自动同步 AI 教练动作配置到数据库。
 *
 * 作用：确保生产环境部署后，AiCoachExerciseConfig 表中的 JSON 配置
 *       （aiAngleConfig、repDirection 等）始终与代码中的定义一致。
 * 安全：只更新已存在的记录，不会创建新记录（新记录仍需手动 seed）。
 */
import { prisma } from './prisma.js'
import { getAiCoachExerciseData } from './ai-coach-exercise-data.js'

export async function syncAiCoachConfig() {
  try {
    const exercises = getAiCoachExerciseData()
    let updatedCount = 0
    let skippedCount = 0

    for (const ex of exercises) {
      const existing = await (prisma as any).aiCoachExerciseConfig.findFirst({
        where: { exerciseNameZh: ex.exerciseNameZh },
      })

      if (!existing) {
        skippedCount++
        continue
      }

      // 检查是否需要更新（对比 JSON 字段）
      const needsUpdate =
        JSON.stringify(existing.aiAngleConfig) !== JSON.stringify(ex.aiAngleConfig) ||
        JSON.stringify(existing.aiRepDetectionConfig) !== JSON.stringify(ex.aiRepDetectionConfig) ||
        JSON.stringify(existing.aiCompensationConfig) !== JSON.stringify(ex.aiCompensationConfig) ||
        JSON.stringify(existing.aiTargetJoints) !== JSON.stringify(ex.aiTargetJoints)

      if (needsUpdate) {
        await (prisma as any).aiCoachExerciseConfig.updateMany({
          where: { exerciseNameZh: ex.exerciseNameZh },
          data: {
            aiTargetJoints: ex.aiTargetJoints,
            aiAngleConfig: ex.aiAngleConfig,
            aiRepDetectionConfig: ex.aiRepDetectionConfig,
            aiCompensationConfig: ex.aiCompensationConfig,
          },
        })
        updatedCount++
      }

      // 同步阶段标准
      const existingStandards = await (prisma as any).aiCoachPhaseStandard.findMany({
        where: { configId: existing.id },
        select: { weekNumber: true, aiStandardAngle: true },
      })

      const needsStandardSync =
        existingStandards.length !== ex.phaseStandards.length ||
        ex.phaseStandards.some((std, i) =>
          existingStandards[i]?.weekNumber !== std.weekNumber ||
          JSON.stringify(existingStandards[i]?.aiStandardAngle) !== JSON.stringify(std.aiStandardAngle)
        )

      if (needsStandardSync) {
        await (prisma as any).aiCoachPhaseStandard.deleteMany({
          where: { configId: existing.id },
        })
        for (const std of ex.phaseStandards) {
          await (prisma as any).aiCoachPhaseStandard.create({
            data: {
              configId: existing.id,
              templateId: std.templateId || null,
              weekNumber: std.weekNumber,
              aiStandardAngle: std.aiStandardAngle,
              aiTempoConfig: std.aiTempoConfig || null,
            },
          })
        }
      }
    }

    if (updatedCount > 0) {
      console.log(`[AI Coach Config] ✅ 更新了 ${updatedCount} 个动作配置，跳过 ${skippedCount} 个（不存在）`)
    } else {
      console.log(`[AI Coach Config] ✅ 所有动作配置已是最新，无需更新`)
    }
  } catch (error) {
    console.error('[AI Coach Config] ❌ 同步失败:', (error as Error).message)
  }
}
