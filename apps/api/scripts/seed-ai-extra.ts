/**
 * 给"可AI检测但尚未配置"的动作补 AiCoachExerciseConfig 并关联。
 *
 *   cd apps/api && npx tsx scripts/seed-ai-extra.ts
 *
 * 机制（见 PoseMonitorModal）：每个动作给一组 3 个关节点 landmarks，运行时按选中侧取点
 * 用 calculateAngle(A,B,C) 算"中间点 B 的夹角"；角度名只是标签，计算是通用的。
 * repDirection(increasing/decreasing/both) 驱动计次；phaseStandards 给各周目标角用于打分。
 *
 * 关联：按 exercise.id 直接设 aiCoachConfigId（最稳）；同时把 config.exerciseNameZh 设为
 * 动作的 nameZh，保证以后 db:seed:rehab 按 nameZh 重链时也能对上。
 *
 * ⚠️ 首版配置：landmarks/方向/目标角为合理缺省，需真机摄像头标定微调。
 */
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

type Spec = {
  id: string
  angleName: string
  pattern?: string[] // 侧别前缀化，如 ['Hip','Knee','Ankle'] → leftHip... / rightHip...
  left?: string[] // 显式左侧 landmarks（覆盖 pattern）
  right?: string[] // 显式右侧
  single?: string[] // 仅一组（无左右，如颈椎）
  repDirection: 'increasing' | 'decreasing' | 'both'
  thr: [number, number] // thresholdMin, thresholdMax
  target: number
  tol: number
  labelZh: string
  comp?: { type: string; joints: string[]; threshold: number; tipZh: string; tipEn: string }[]
}

const sidePrefix = (p: string[], side: 'left' | 'right') =>
  p.map((j) => (j === 'nose' ? 'nose' : side + j))

// —— 21 个待配动作 ——
const SPECS: Spec[] = [
  // 膝 KNEE
  { id: 'slr', angleName: 'hipFlexion', pattern: ['Shoulder', 'Hip', 'Knee'], repDirection: 'decreasing', thr: [110, 180], target: 135, tol: 15, labelZh: '抬腿角度',
    comp: [{ type: 'kneeBend', joints: ['Hip', 'Knee', 'Ankle'], threshold: 20, tipZh: '抬腿时膝盖保持伸直', tipEn: 'Keep knee straight while raising' }] },
  { id: 'heel_slide', angleName: 'kneeFlexion', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'decreasing', thr: [60, 175], target: 100, tol: 20, labelZh: '屈膝角度' },
  { id: 'terminal_knee_extension', angleName: 'kneeExtension', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'increasing', thr: [150, 185], target: 178, tol: 8, labelZh: '伸膝角度' },
  { id: 'seated_knee_extension', angleName: 'kneeExtension', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'increasing', thr: [90, 185], target: 170, tol: 15, labelZh: '伸膝角度',
    comp: [{ type: 'trunkLean', joints: ['nose', 'leftHip', 'rightHip'], threshold: 15, tipZh: '背挺直，不要后仰借力', tipEn: 'Keep back upright' }] },
  { id: 'heel_raise', angleName: 'anklePlantarflexion', pattern: ['Knee', 'Ankle', 'FootIndex'], repDirection: 'increasing', thr: [90, 165], target: 135, tol: 15, labelZh: '提踵角度' },
  { id: 'mini_squat', angleName: 'kneeFlexion', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'decreasing', thr: [110, 175], target: 120, tol: 15, labelZh: '屈膝角度',
    comp: [{ type: 'kneeValgus', joints: ['Hip', 'Knee', 'Ankle'], threshold: 15, tipZh: '膝盖对准脚尖，不要内扣', tipEn: 'Knees track over toes' }] },
  { id: 'forward_lunge', angleName: 'kneeFlexion', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'decreasing', thr: [85, 175], target: 95, tol: 15, labelZh: '前膝角度' },
  { id: 'standing_hamstring_curl', angleName: 'kneeFlexion', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'decreasing', thr: [40, 175], target: 60, tol: 20, labelZh: '勾腿角度' },

  // 髋 HIP
  { id: 'step_up', angleName: 'kneeExtension', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'increasing', thr: [90, 180], target: 170, tol: 15, labelZh: '伸膝角度' },
  { id: 'sit_to_stand_mini_squat', angleName: 'kneeExtension', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'increasing', thr: [90, 180], target: 170, tol: 15, labelZh: '伸膝角度' },
  { id: 'standing_hip_extension', angleName: 'hipExtension', pattern: ['Shoulder', 'Hip', 'Knee'], repDirection: 'increasing', thr: [150, 195], target: 178, tol: 12, labelZh: '伸髋角度',
    comp: [{ type: 'trunkLean', joints: ['nose', 'leftHip', 'rightHip'], threshold: 15, tipZh: '上身不要前倾', tipEn: 'Keep trunk upright' }] },
  { id: 'hip_abduction_supine', angleName: 'hipAbduction', left: ['leftKnee', 'leftHip', 'rightHip'], right: ['rightKnee', 'rightHip', 'leftHip'], repDirection: 'increasing', thr: [60, 130], target: 110, tol: 15, labelZh: '外展角度' },
  { id: 'standing_hip_abduction', angleName: 'hipAbduction', left: ['leftKnee', 'leftHip', 'rightHip'], right: ['rightKnee', 'rightHip', 'leftHip'], repDirection: 'increasing', thr: [60, 130], target: 110, tol: 15, labelZh: '外展角度' },

  // 肩 SHOULDER
  { id: 'wall_climbing_forward', angleName: 'shoulderFlexion', pattern: ['Hip', 'Shoulder', 'Elbow'], repDirection: 'increasing', thr: [30, 180], target: 150, tol: 15, labelZh: '前屈角度',
    comp: [{ type: 'shoulderShrug', joints: ['leftShoulder', 'rightShoulder', 'nose'], threshold: 10, tipZh: '手指带动，不要耸肩', tipEn: 'Let fingers lead, no shrug' }] },
  { id: 'wall_climbing_side', angleName: 'shoulderAbduction', pattern: ['Hip', 'Shoulder', 'Elbow'], repDirection: 'increasing', thr: [30, 180], target: 150, tol: 15, labelZh: '外展角度' },

  // 肘 ELBOW
  { id: 'elbow_rom_braced', angleName: 'elbowFlexion', pattern: ['Shoulder', 'Elbow', 'Wrist'], repDirection: 'both', thr: [20, 150], target: 110, tol: 20, labelZh: '肘屈伸角度' },
  { id: 'cuff_scapular_stability', angleName: 'shoulderRotation', pattern: ['Shoulder', 'Elbow', 'Wrist'], repDirection: 'both', thr: [30, 120], target: 90, tol: 20, labelZh: '肩旋转角度' },

  // 颈 NECK
  { id: 'upper_limb_arom', angleName: 'shoulderFlexion', pattern: ['Hip', 'Shoulder', 'Elbow'], repDirection: 'increasing', thr: [30, 180], target: 120, tol: 20, labelZh: '肩活动角度' },
  { id: 'cervical_arom_gentle', angleName: 'cervicalNeutral', single: ['leftShoulder', 'nose', 'rightShoulder'], repDirection: 'both', thr: [150, 190], target: 175, tol: 15, labelZh: '颈部居中角度' },

  // 腰 LUMBAR
  { id: 'wall_squat', angleName: 'kneeFlexion', pattern: ['Hip', 'Knee', 'Ankle'], repDirection: 'decreasing', thr: [110, 175], target: 120, tol: 15, labelZh: '屈膝角度' },

  // 踝 ANKLE
  { id: 'ankle_dorsiflexion_plantarflexion_rom', angleName: 'ankleMotion', pattern: ['Knee', 'Ankle', 'FootIndex'], repDirection: 'both', thr: [70, 160], target: 110, tol: 20, labelZh: '踝活动角度' },
]

function buildAngleConfig(s: Spec) {
  if (s.single) {
    return [{ side: 'left', name: s.angleName, landmarks: s.single, labelZh: s.labelZh }]
  }
  const left = s.left || sidePrefix(s.pattern!, 'left')
  const right = s.right || sidePrefix(s.pattern!, 'right')
  return [
    { side: 'left', name: s.angleName, landmarks: left, labelZh: `左${s.labelZh}` },
    { side: 'right', name: s.angleName, landmarks: right, labelZh: `右${s.labelZh}` },
  ]
}

async function main() {
  let configured = 0
  const missing: string[] = []
  for (const s of SPECS) {
    const ex = await prisma.exercise.findUnique({ where: { id: s.id }, select: { id: true, nameZh: true, nameEn: true, bodyPart: true } })
    if (!ex) { missing.push(s.id); continue }

    const angleConfig = buildAngleConfig(s)
    const targetJoints = Array.from(new Set(angleConfig.flatMap((a) => a.landmarks)))
    const compConfig = (s.comp || []).map((c) => ({
      type: c.type,
      watchJoints: c.joints.map((j) => (j === 'nose' || j.startsWith('left') || j.startsWith('right') ? j : 'left' + j)),
      threshold: c.threshold,
      tipZh: c.tipZh,
      tipEn: c.tipEn,
    }))

    // 幂等：先删同名旧配置（级联其阶段标准），并解除引用
    const old = await prisma.aiCoachExerciseConfig.findFirst({ where: { exerciseNameZh: ex.nameZh } })
    if (old) {
      await prisma.exercise.updateMany({ where: { aiCoachConfigId: old.id }, data: { aiCoachConfigId: null } })
      await prisma.aiCoachPhaseStandard.deleteMany({ where: { configId: old.id } })
      await prisma.aiCoachExerciseConfig.delete({ where: { id: old.id } })
    }

    const config = await prisma.aiCoachExerciseConfig.create({
      data: {
        exerciseNameZh: ex.nameZh,
        exerciseNameEn: ex.nameEn,
        bodyPart: ex.bodyPart || 'OTHER',
        aiTargetJoints: targetJoints,
        aiAngleConfig: angleConfig,
        aiRepDetectionConfig: { angleName: s.angleName, thresholdMin: s.thr[0], thresholdMax: s.thr[1], direction: 'both', repDirection: s.repDirection },
        aiCompensationConfig: compConfig,
      },
    })

    // 各周目标标准（1..16 周，恒定目标；首版，可后续按阶段细化）
    for (let wk = 1; wk <= 16; wk++) {
      await prisma.aiCoachPhaseStandard.create({
        data: {
          configId: config.id,
          weekNumber: wk,
          aiStandardAngle: [{ angleName: s.angleName, targetAngle: s.target, tolerance: s.tol }],
          aiTempoConfig: { phaseUp: 2, phaseHold: 2, phaseDown: 2, unit: 'seconds' },
        },
      })
    }

    await prisma.exercise.update({ where: { id: ex.id }, data: { aiCoachConfigId: config.id } })
    configured++
    console.log(`  ✅ ${ex.nameZh} (${ex.bodyPart}) · ${s.angleName} · ${s.repDirection}`)
  }
  console.log(`\n配置完成：${configured}/${SPECS.length}`)
  if (missing.length) console.warn('⚠️ 未找到动作:', missing.join(', '))

  const withAI = await prisma.exercise.count({ where: { NOT: { aiCoachConfigId: null } } })
  console.log(`动作库现有AI能力：${withAI} 个`)
}

main().catch((e) => { console.error('❌', e); process.exit(1) }).finally(() => prisma.$disconnect())
