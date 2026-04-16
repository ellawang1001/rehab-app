/**
 * 数据库种子文件 - 导入基础数据
 *
 * 使用方法：
 * npx prisma db seed
 */

import { PrismaClient } from '@prisma/client'
import { getAiCoachExerciseData } from '../src/lib/ai-coach-exercise-data.js'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 开始导入种子数据...\n')

  // 1. 导入 AI 教练动作配置
  console.log('正在导入 AI 教练动作配置...')
  const aiCoachExercises = getAiCoachExerciseData()
  let aiConfigCount = 0
  let aiStandardCount = 0

  for (const ex of aiCoachExercises) {
    const exists = await (prisma as any).aiCoachExerciseConfig.findFirst({
      where: { exerciseNameZh: ex.exerciseNameZh },
    })

    if (!exists) {
      const config = await (prisma as any).aiCoachExerciseConfig.create({
        data: {
          exerciseNameZh: ex.exerciseNameZh,
          exerciseNameEn: ex.exerciseNameEn,
          bodyPart: ex.bodyPart,
          aiTargetJoints: ex.aiTargetJoints,
          aiAngleConfig: ex.aiAngleConfig,
          aiRepDetectionConfig: ex.aiRepDetectionConfig,
          aiCompensationConfig: ex.aiCompensationConfig,
        },
      })
      aiConfigCount++

      // 插入阶段标准
      for (const std of ex.phaseStandards) {
        await (prisma as any).aiCoachPhaseStandard.create({
          data: {
            configId: config.id,
            templateId: std.templateId || null,
            weekNumber: std.weekNumber,
            aiStandardAngle: std.aiStandardAngle,
            aiTempoConfig: std.aiTempoConfig || null,
          },
        })
        aiStandardCount++
      }
    } else {
      // 已存在时更新 JSON 配置（保证左右侧配置、补偿提示等与代码同步）
      await (prisma as any).aiCoachExerciseConfig.updateMany({
        where: { exerciseNameZh: ex.exerciseNameZh },
        data: {
          aiTargetJoints: ex.aiTargetJoints,
          aiAngleConfig: ex.aiAngleConfig,
          aiRepDetectionConfig: ex.aiRepDetectionConfig,
          aiCompensationConfig: ex.aiCompensationConfig,
        },
      })
      aiConfigCount++

      // 同步阶段标准：删除旧的，重新创建
      await (prisma as any).aiCoachPhaseStandard.deleteMany({
        where: { configId: exists.id },
      })
      for (const std of ex.phaseStandards) {
        await (prisma as any).aiCoachPhaseStandard.create({
          data: {
            configId: exists.id,
            templateId: std.templateId || null,
            weekNumber: std.weekNumber,
            aiStandardAngle: std.aiStandardAngle,
            aiTempoConfig: std.aiTempoConfig || null,
          },
        })
        aiStandardCount++
      }
    }
  }
  console.log(`  AI 教练配置导入完成: ${aiConfigCount} 个动作, ${aiStandardCount} 条阶段标准\n`)

  // 2. 将 Exercise 表中 nameZh 匹配的动作关联到对应的 AI 配置
  console.log('正在关联 Exercise → AiCoachExerciseConfig...')
  let linkedCount = 0
  const allConfigs = await (prisma as any).aiCoachExerciseConfig.findMany({
    select: { id: true, exerciseNameZh: true },
  })
  for (const config of allConfigs) {
    const updated = await (prisma as any).exercise.updateMany({
      where: { nameZh: config.exerciseNameZh, aiCoachConfigId: null },
      data: { aiCoachConfigId: config.id },
    })
    if (updated.count > 0) {
      console.log(`  ✅ "${config.exerciseNameZh}" → ${updated.count} 条`)
      linkedCount += updated.count
    }
  }
  console.log(`  共关联 ${linkedCount} 条 Exercise 记录\n`)
  console.log('='.repeat(50))
  console.log('✅ 种子数据导入完成！')
  console.log('='.repeat(50))
}

main()
  .catch((e) => {
    console.error('❌ 导入失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


function getAiCoachExerciseData() {
  return [
    // ===== 肩关节 (SHOULDER) =====
    {
      exerciseNameZh: '钟摆样运动-环绕钟摆',
      exerciseNameEn: 'Pendulum - Circular',
      bodyPart: 'SHOULDER',
      // 包含左右两侧所有需要的关节点
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftHip', 'rightHip'],
      // 左右两侧角度配置
      aiAngleConfig: [
        { side: 'left', name: 'pendulumSwing', landmarks: ['nose', 'leftShoulder', 'leftElbow'], labelZh: '左臂摆动幅度角' },
        { side: 'right', name: 'pendulumSwing', landmarks: ['nose', 'rightShoulder', 'rightElbow'], labelZh: '右臂摆动幅度角' },
      ],
      aiRepDetectionConfig: { angleName: 'pendulumSwing', thresholdMin: 10, thresholdMax: 30, direction: 'circular', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体保持直立，靠重力自然摆动，不要弯腰', tipEn: 'Keep body upright, swing naturally by gravity' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 15, tolerance: 10 }], aiTempoConfig: { phasePerRep: 4, unit: 'seconds', noteZh: '缓慢画圈', noteEn: 'Slow circles' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 20, tolerance: 10 }], aiTempoConfig: { phasePerRep: 4, unit: 'seconds', noteZh: '逐渐增大画圈范围', noteEn: 'Gradually increase circle size' } },
      ],
    },
    {
      exerciseNameZh: '钟摆样运动-前后向钟摆',
      exerciseNameEn: 'Pendulum - Forward/Backward',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'pendulumSwing', landmarks: ['nose', 'leftShoulder', 'leftElbow'], labelZh: '左臂摆动幅度角' },
        { side: 'right', name: 'pendulumSwing', landmarks: ['nose', 'rightShoulder', 'rightElbow'], labelZh: '右臂摆动幅度角' },
      ],
      aiRepDetectionConfig: { angleName: 'pendulumSwing', thresholdMin: 10, thresholdMax: 25, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体保持直立，靠重力自然前后摆动', tipEn: 'Keep body upright, swing naturally' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 15, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 20, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '钟摆样运动-侧向钟摆',
      exerciseNameEn: 'Pendulum - Side-to-Side',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'pendulumSwing', landmarks: ['nose', 'leftShoulder', 'leftElbow'], labelZh: '左臂摆动幅度角' },
        { side: 'right', name: 'pendulumSwing', landmarks: ['nose', 'rightShoulder', 'rightElbow'], labelZh: '右臂摆动幅度角' },
      ],
      aiRepDetectionConfig: { angleName: 'pendulumSwing', thresholdMin: 10, thresholdMax: 25, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体保持直立，不要侧弯代偿', tipEn: 'Keep body upright, no side bending' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 15, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'pendulumSwing', targetAngle: 20, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '肘关节运动',
      exerciseNameEn: 'Elbow Range of Motion',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'],
      aiAngleConfig: [
        { side: 'left', name: 'elbowFlexion', landmarks: ['leftShoulder', 'leftElbow', 'leftWrist'], labelZh: '左肘关节屈伸角度' },
        { side: 'right', name: 'elbowFlexion', landmarks: ['rightShoulder', 'rightElbow', 'rightWrist'], labelZh: '右肘关节屈伸角度' },
      ],
      aiRepDetectionConfig: { angleName: 'elbowFlexion', thresholdMin: 20, thresholdMax: 145, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '肩部放松，不要耸肩带动肘部', tipEn: 'Relax shoulders, do not shrug' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'elbowFlexion', targetAngle: 90, tolerance: 20 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'elbowFlexion', targetAngle: 110, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'elbowFlexion', targetAngle: 130, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '绕肩',
      exerciseNameEn: 'Shoulder Rolls',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderElevation', landmarks: ['nose', 'leftShoulder', 'leftHip'], labelZh: '左肩部抬升角度' },
        { side: 'right', name: 'shoulderElevation', landmarks: ['nose', 'rightShoulder', 'rightHip'], labelZh: '右肩部抬升角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderElevation', thresholdMin: 5, thresholdMax: 20, direction: 'circular', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体保持直立，不要躯干扭转代偿', tipEn: 'Keep body upright, no trunk twisting' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'shoulderElevation', targetAngle: 10, tolerance: 8 }], aiTempoConfig: { phasePerRep: 4, unit: 'seconds', noteZh: '缓慢画小圈', noteEn: 'Slow small circles' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderElevation', targetAngle: 15, tolerance: 8 }], aiTempoConfig: { phasePerRep: 4, unit: 'seconds', noteZh: '逐渐增大画圈范围', noteEn: 'Gradually increase circle size' } },
      ],
    },
    {
      exerciseNameZh: '挺胸夹背',
      exerciseNameEn: 'Chest Open / Scapular Retraction',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'scapularRetraction', landmarks: ['leftShoulder', 'nose', 'rightShoulder'], labelZh: '双肩后展角度' },
      ],
      aiRepDetectionConfig: { angleName: 'scapularRetraction', thresholdMin: 5, thresholdMax: 15, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '挺胸但不要腰部过度前凸', tipEn: 'Chest out but do not over-arch lower back' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'scapularRetraction', targetAngle: 5, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'scapularRetraction', targetAngle: 8, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'scapularRetraction', targetAngle: 10, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'scapularRetraction', targetAngle: 10, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '耸肩',
      exerciseNameEn: 'Shoulder Shrugs',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderElevation', landmarks: ['nose', 'leftShoulder', 'leftHip'], labelZh: '左肩部上抬角度' },
        { side: 'right', name: 'shoulderElevation', landmarks: ['nose', 'rightShoulder', 'rightHip'], labelZh: '右肩部上抬角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderElevation', thresholdMin: 5, thresholdMax: 15, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '不要躯干后仰代偿，纯靠肩部力量', tipEn: 'Do not lean back, use shoulder strength only' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'shoulderElevation', targetAngle: 10, tolerance: 8 }], aiTempoConfig: { phaseUp: 1, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderElevation', targetAngle: 12, tolerance: 8 }], aiTempoConfig: { phaseUp: 1, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '前屈活动度',
      exerciseNameEn: 'Shoulder Flexion ROM',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderFlexion', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩前屈角度' },
        { side: 'right', name: 'shoulderFlexion', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩前屈角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderFlexion', thresholdMin: 10, thresholdMax: 175, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体站直，不要腰部后仰代偿', tipEn: 'Stand straight, do not lean back' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '上抬过程中肩部保持放松下沉', tipEn: 'Keep shoulders relaxed and down' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 60, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 80, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 100, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 120, tolerance: 12 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 150, tolerance: 12 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 170, tolerance: 10 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '外展活动度',
      exerciseNameEn: 'Shoulder Abduction ROM',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderAbduction', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩外展角度' },
        { side: 'right', name: 'shoulderAbduction', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩外展角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderAbduction', thresholdMin: 10, thresholdMax: 180, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体不要向对侧倾斜代偿', tipEn: 'Do not lean to opposite side' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '肩部放松下沉，不要耸肩', tipEn: 'Keep shoulders relaxed, do not shrug' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 60, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 80, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 100, tolerance: 15 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 120, tolerance: 12 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 150, tolerance: 12 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 175, tolerance: 10 }], aiTempoConfig: { phaseUp: 3, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '仰卧位木棍辅助外旋',
      exerciseNameEn: 'Supine Stick-Assisted External Rotation',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderExternalRotation', landmarks: ['leftShoulder', 'leftElbow', 'leftWrist'], labelZh: '左肩外旋角度' },
        { side: 'right', name: 'shoulderExternalRotation', landmarks: ['rightShoulder', 'rightElbow', 'rightWrist'], labelZh: '右肩外旋角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderExternalRotation', thresholdMin: 10, thresholdMax: 90, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'elbowAwayFromBody', watchJoints: ['leftShoulder', 'leftElbow', 'leftHip'], threshold: 15, tipZh: '左肘贴紧身体两侧，不要外展代偿', tipEn: 'Keep left elbow close to body' },
        { side: 'right', type: 'elbowAwayFromBody', watchJoints: ['rightShoulder', 'rightElbow', 'rightHip'], threshold: 15, tipZh: '右肘贴紧身体两侧，不要外展代偿', tipEn: 'Keep right elbow close to body' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 20, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 30, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 40, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 50, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 60, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 75, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '内旋活动度',
      exerciseNameEn: 'Shoulder Internal Rotation ROM',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderInternalRotation', landmarks: ['leftShoulder', 'leftElbow', 'leftWrist'], labelZh: '左肩内旋角度' },
        { side: 'right', name: 'shoulderInternalRotation', landmarks: ['rightShoulder', 'rightElbow', 'rightWrist'], labelZh: '右肩内旋角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderInternalRotation', thresholdMin: 10, thresholdMax: 75, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'elbowAwayFromBody', watchJoints: ['leftShoulder', 'leftElbow', 'leftHip'], threshold: 15, tipZh: '左肘贴紧身体，不要外展代偿', tipEn: 'Keep left elbow close to body' },
        { side: 'right', type: 'elbowAwayFromBody', watchJoints: ['rightShoulder', 'rightElbow', 'rightHip'], threshold: 15, tipZh: '右肘贴紧身体，不要外展代偿', tipEn: 'Keep right elbow close to body' },
      ],
      phaseStandards: [
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 20, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 30, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 45, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 60, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 70, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '前屈爬墙-人正对墙壁',
      exerciseNameEn: 'Forward Wall Climb',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderFlexion', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩前屈最大角度' },
        { side: 'right', name: 'shoulderFlexion', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩前屈最大角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderFlexion', thresholdMin: 10, thresholdMax: 180, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体贴近墙壁，不要后仰', tipEn: 'Stay close to wall, do not lean back' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '爬墙过程中肩部下沉，不要耸肩', tipEn: 'Keep shoulders down while climbing' },
        { side: 'left', type: 'elbowBend', watchJoints: ['leftShoulder', 'leftElbow', 'leftWrist'], threshold: 30, tipZh: '左臂尽量伸直，不要过度屈肘', tipEn: 'Keep left arm as straight as possible' },
        { side: 'right', type: 'elbowBend', watchJoints: ['rightShoulder', 'rightElbow', 'rightWrist'], threshold: 30, tipZh: '右臂尽量伸直，不要过度屈肘', tipEn: 'Keep right arm as straight as possible' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 90, tolerance: 20 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds', noteZh: '缓慢上爬，到最高点停留5秒', noteEn: 'Climb slowly, hold 5s at top' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 105, tolerance: 15 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 120, tolerance: 15 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 140, tolerance: 12 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 160, tolerance: 12 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 175, tolerance: 10 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '外展爬墙-人侧对墙壁',
      exerciseNameEn: 'Side Wall Climb (Abduction)',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderAbduction', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩外展最大角度' },
        { side: 'right', name: 'shoulderAbduction', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩外展最大角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderAbduction', thresholdMin: 10, thresholdMax: 180, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '身体不要向对侧倾斜', tipEn: 'Do not lean to opposite side' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '肩部保持放松，不要耸肩', tipEn: 'Keep shoulders relaxed' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 90, tolerance: 20 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds', noteZh: '缓慢侧爬，到最高点停留5秒', noteEn: 'Climb sideways slowly, hold 5s at top' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 105, tolerance: 15 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 120, tolerance: 15 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 140, tolerance: 12 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 160, tolerance: 12 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 175, tolerance: 10 }], aiTempoConfig: { phaseUp: 5, phaseHold: 5, phaseDown: 5, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '肩关节力量训练-前屈',
      exerciseNameEn: 'Shoulder Strength - Flexion',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderFlexion', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩前屈角度' },
        { side: 'right', name: 'shoulderFlexion', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩前屈角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderFlexion', thresholdMin: 10, thresholdMax: 130, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '躯干保持稳定，不要前后晃动代偿', tipEn: 'Keep trunk stable' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '肩部放松下沉，不要用斜方肌代偿', tipEn: 'Keep shoulders relaxed' },
      ],
      phaseStandards: [
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 60, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds', noteZh: '上抬快、下放慢', noteEn: 'Fast up, slow down' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 75, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 10, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 90, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderFlexion', targetAngle: 90, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 3, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '肩关节力量训练-外展',
      exerciseNameEn: 'Shoulder Strength - Abduction',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderAbduction', landmarks: ['leftHip', 'leftShoulder', 'leftElbow'], labelZh: '左肩外展角度' },
        { side: 'right', name: 'shoulderAbduction', landmarks: ['rightHip', 'rightShoulder', 'rightElbow'], labelZh: '右肩外展角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderAbduction', thresholdMin: 10, thresholdMax: 130, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '躯干保持稳定，不要侧倾代偿', tipEn: 'Keep trunk stable' },
        { type: 'shoulderShrug', watchJoints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '肩部放松，不要耸肩代偿', tipEn: 'Keep shoulders relaxed' },
      ],
      phaseStandards: [
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 60, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds', noteZh: '上抬快、下放慢', noteEn: 'Fast up, slow down' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 75, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 10, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 90, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderAbduction', targetAngle: 90, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 3, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '肩关节力量训练-内旋',
      exerciseNameEn: 'Shoulder Strength - Internal Rotation',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderInternalRotation', landmarks: ['leftShoulder', 'leftElbow', 'leftWrist'], labelZh: '左肩内旋角度' },
        { side: 'right', name: 'shoulderInternalRotation', landmarks: ['rightShoulder', 'rightElbow', 'rightWrist'], labelZh: '右肩内旋角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderInternalRotation', thresholdMin: 10, thresholdMax: 70, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'elbowAwayFromBody', watchJoints: ['leftShoulder', 'leftElbow', 'leftHip'], threshold: 15, tipZh: '左肘贴紧体侧，不要外展', tipEn: 'Keep left elbow close to body' },
        { side: 'right', type: 'elbowAwayFromBody', watchJoints: ['rightShoulder', 'rightElbow', 'rightHip'], threshold: 15, tipZh: '右肘贴紧体侧，不要外展', tipEn: 'Keep right elbow close to body' },
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '躯干保持正直，不要扭转代偿', tipEn: 'Keep trunk upright' },
      ],
      phaseStandards: [
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 30, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 40, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 10, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 50, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderInternalRotation', targetAngle: 60, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '肩关节力量训练-外旋',
      exerciseNameEn: 'Shoulder Strength - External Rotation',
      bodyPart: 'SHOULDER',
      aiTargetJoints: ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'],
      aiAngleConfig: [
        { side: 'left', name: 'shoulderExternalRotation', landmarks: ['leftShoulder', 'leftElbow', 'leftWrist'], labelZh: '左肩外旋角度' },
        { side: 'right', name: 'shoulderExternalRotation', landmarks: ['rightShoulder', 'rightElbow', 'rightWrist'], labelZh: '右肩外旋角度' },
      ],
      aiRepDetectionConfig: { angleName: 'shoulderExternalRotation', thresholdMin: 10, thresholdMax: 70, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'elbowAwayFromBody', watchJoints: ['leftShoulder', 'leftElbow', 'leftHip'], threshold: 15, tipZh: '左肘贴紧体侧，这是最常见的代偿', tipEn: 'Keep left elbow close to body' },
        { side: 'right', type: 'elbowAwayFromBody', watchJoints: ['rightShoulder', 'rightElbow', 'rightHip'], threshold: 15, tipZh: '右肘贴紧体侧，这是最常见的代偿', tipEn: 'Keep right elbow close to body' },
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 10, tipZh: '躯干保持正直，不要扭转', tipEn: 'Keep trunk upright' },
      ],
      phaseStandards: [
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 30, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 40, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 10, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 50, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'shoulderExternalRotation', targetAngle: 60, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    // ===== 膝关节 (KNEE) =====
    {
      exerciseNameZh: '踝泵',
      exerciseNameEn: 'Ankle Pump',
      bodyPart: 'KNEE',
      aiTargetJoints: ['leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle', 'leftHip', 'rightHip', 'leftFootIndex', 'rightFootIndex'],
      aiAngleConfig: [
        { side: 'left', name: 'ankleDorsiflexion', landmarks: ['leftKnee', 'leftAnkle', 'leftFootIndex'], labelZh: '左踝背屈角度' },
        { side: 'right', name: 'ankleDorsiflexion', landmarks: ['rightKnee', 'rightAnkle', 'rightFootIndex'], labelZh: '右踝背屈角度' },
      ],
      aiRepDetectionConfig: { angleName: 'ankleDorsiflexion', thresholdMin: 10, thresholdMax: 30, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'kneeBend', watchJoints: ['leftHip', 'leftKnee', 'leftAnkle'], threshold: 15, tipZh: '左膝关节保持伸直，不要屈膝代偿', tipEn: 'Keep left knee straight' },
        { side: 'right', type: 'kneeBend', watchJoints: ['rightHip', 'rightKnee', 'rightAnkle'], threshold: 15, tipZh: '右膝关节保持伸直，不要屈膝代偿', tipEn: 'Keep right knee straight' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'ankleDorsiflexion', targetAngle: 15, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds', noteZh: '用力勾脚尖，再用力绷脚', noteEn: 'Pull toes up hard, then push down' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'ankleDorsiflexion', targetAngle: 20, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '伸膝练习',
      exerciseNameEn: 'Knee Extension Exercise',
      bodyPart: 'KNEE',
      aiTargetJoints: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'],
      aiAngleConfig: [
        { side: 'left', name: 'kneeExtension', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'], labelZh: '左膝关节伸直角度' },
        { side: 'right', name: 'kneeExtension', landmarks: ['rightHip', 'rightKnee', 'rightAnkle'], labelZh: '右膝关节伸直角度' },
      ],
      aiRepDetectionConfig: { angleName: 'kneeExtension', thresholdMin: 20, thresholdMax: 180, direction: 'both' },
      aiCompensationConfig: [
        { side: 'left', type: 'hipFlexion', watchJoints: ['leftHip', 'leftKnee', 'leftAnkle'], threshold: 15, tipZh: '左髋部保持稳定，不要抬腿时屈髋代偿', tipEn: 'Keep left hip stable' },
        { side: 'right', type: 'hipFlexion', watchJoints: ['rightHip', 'rightKnee', 'rightAnkle'], threshold: 15, tipZh: '右髋部保持稳定，不要抬腿时屈髋代偿', tipEn: 'Keep right hip stable' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 160, tolerance: 20 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds', noteZh: '到最高点时伸直膝盖，保持5秒', noteEn: 'Fully extend at top, hold 5s' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 170, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 175, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 178, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 180, tolerance: 3 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '直腿抬高练习',
      exerciseNameEn: 'Straight Leg Raise',
      bodyPart: 'KNEE',
      aiTargetJoints: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle', 'nose'],
      aiAngleConfig: [
        { side: 'left', name: 'hipFlexion', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'], labelZh: '左腿抬高高度角度' },
        { side: 'left', name: 'kneeExtension', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'], labelZh: '左膝关节伸直角度' },
        { side: 'right', name: 'hipFlexion', landmarks: ['rightHip', 'rightKnee', 'rightAnkle'], labelZh: '右腿抬高高度角度' },
        { side: 'right', name: 'kneeExtension', landmarks: ['rightHip', 'rightKnee', 'rightAnkle'], labelZh: '右膝关节伸直角度' },
      ],
      aiRepDetectionConfig: { angleName: 'hipFlexion', thresholdMin: 10, thresholdMax: 55, direction: 'both' },
      aiCompensationConfig: [
        { side: 'left', type: 'kneeBend', watchJoints: ['leftHip', 'leftKnee', 'leftAnkle'], threshold: 20, tipZh: '左腿抬高过程中膝盖保持伸直，不要屈膝', tipEn: 'Keep left knee straight during raise' },
        { side: 'right', type: 'kneeBend', watchJoints: ['rightHip', 'rightKnee', 'rightAnkle'], threshold: 20, tipZh: '右腿抬高过程中膝盖保持伸直，不要屈膝', tipEn: 'Keep right knee straight during raise' },
        { type: 'hipHike', watchJoints: ['leftHip', 'rightHip', 'nose'], threshold: 10, tipZh: '不要骨盆倾斜代偿，用大腿前侧发力', tipEn: 'No pelvic tilt, use quad strength' },
      ],
      phaseStandards: [
        { weekNumber: 1, aiStandardAngle: [{ angleName: 'hipFlexion', targetAngle: 25, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 3, unit: 'seconds', noteZh: '膝盖完全伸直抬起，保持3秒', noteEn: 'Raise with knee straight, hold 3s' } },
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'hipFlexion', targetAngle: 35, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'hipFlexion', targetAngle: 40, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'hipFlexion', targetAngle: 45, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'hipFlexion', targetAngle: 50, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 5, phaseDown: 3, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '坐姿伸膝训练',
      exerciseNameEn: 'Seated Knee Extension',
      bodyPart: 'KNEE',
      aiTargetJoints: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle', 'nose'],
      aiAngleConfig: [
        { side: 'left', name: 'kneeExtension', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'], labelZh: '左膝关节伸直角度' },
        { side: 'right', name: 'kneeExtension', landmarks: ['rightHip', 'rightKnee', 'rightAnkle'], labelZh: '右膝关节伸直角度' },
      ],
      aiRepDetectionConfig: { angleName: 'kneeExtension', thresholdMin: 30, thresholdMax: 180, direction: 'both' },
      aiCompensationConfig: [
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 15, tipZh: '背部保持挺直，不要身体后仰代偿', tipEn: 'Keep back straight' },
        { side: 'left', type: 'hipFlexion', watchJoints: ['leftHip', 'leftKnee', 'leftAnkle'], threshold: 15, tipZh: '左大腿保持贴住座椅，不要抬大腿代偿', tipEn: 'Keep left thigh on seat' },
        { side: 'right', type: 'hipFlexion', watchJoints: ['rightHip', 'rightKnee', 'rightAnkle'], threshold: 15, tipZh: '右大腿保持贴住座椅，不要抬大腿代偿', tipEn: 'Keep right thigh on seat' },
      ],
      phaseStandards: [
        { weekNumber: 2, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 150, tolerance: 20 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds', noteZh: '缓慢伸直，到最高点停留2秒', noteEn: 'Extend slowly, hold 2s at top' } },
        { weekNumber: 3, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 165, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 175, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'kneeExtension', targetAngle: 180, tolerance: 5 }], aiTempoConfig: { phaseUp: 2, phaseHold: 3, phaseDown: 2, unit: 'seconds' } },
      ],
    },
    {
      exerciseNameZh: '站立屈膝训练',
      exerciseNameEn: 'Standing Knee Flexion',
      bodyPart: 'KNEE',
      aiTargetJoints: ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle', 'nose'],
      aiAngleConfig: [
        { side: 'left', name: 'kneeFlexion', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'], labelZh: '左膝关节屈曲角度' },
        { side: 'right', name: 'kneeFlexion', landmarks: ['rightHip', 'rightKnee', 'rightAnkle'], labelZh: '右膝关节屈曲角度' },
      ],
      aiRepDetectionConfig: { angleName: 'kneeFlexion', thresholdMin: 10, thresholdMax: 150, direction: 'both', repDirection: 'decreasing' },
      aiCompensationConfig: [
        { side: 'left', type: 'kneeValgus', watchJoints: ['leftHip', 'leftKnee', 'leftAnkle'], threshold: 15, tipZh: '左膝盖不要内扣，对准脚尖方向', tipEn: 'Do not let left knee collapse inward' },
        { side: 'right', type: 'kneeValgus', watchJoints: ['rightHip', 'rightKnee', 'rightAnkle'], threshold: 15, tipZh: '右膝盖不要内扣，对准脚尖方向', tipEn: 'Do not let right knee collapse inward' },
        { type: 'trunkLean', watchJoints: ['nose', 'leftHip', 'rightHip'], threshold: 15, tipZh: '上半身保持直立，不要前倾代偿', tipEn: 'Keep upper body upright' },
        { type: 'hipHike', watchJoints: ['leftHip', 'rightHip', 'nose'], threshold: 10, tipZh: '骨盆保持稳定，不要一侧抬高代偿', tipEn: 'Keep pelvis stable' },
      ],
      phaseStandards: [
        { weekNumber: 4, aiStandardAngle: [{ angleName: 'kneeFlexion', targetAngle: 80, tolerance: 15 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds', noteZh: '缓慢屈膝，控制下放速度', noteEn: 'Flex slowly, control descent' } },
        { weekNumber: 5, aiStandardAngle: [{ angleName: 'kneeFlexion', targetAngle: 95, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 6, aiStandardAngle: [{ angleName: 'kneeFlexion', targetAngle: 110, tolerance: 12 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 8, aiStandardAngle: [{ angleName: 'kneeFlexion', targetAngle: 120, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
        { weekNumber: 12, aiStandardAngle: [{ angleName: 'kneeFlexion', targetAngle: 135, tolerance: 10 }], aiTempoConfig: { phaseUp: 2, phaseHold: 1, phaseDown: 3, unit: 'seconds' } },
      ],
    },
  ]
}
