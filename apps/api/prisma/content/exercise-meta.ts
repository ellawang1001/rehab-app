/**
 * 动作级补充元数据（发力肌 / 体位，双语）。
 *
 * 来源：动作库审阅稿（00-exercise-library-knee.md / 00-exercise-library-shoulder.md），
 * 这两份库表给了「发力肌（动图高亮）」与「体位」。其余部位（髋/肘/腕/颈/腰/踝）
 * 暂无成稿库表，workingMuscle 留空、posture 按需后补——不臆造解剖数据。
 *
 * 动作名 / 描述 / 注意 / 动图来自 动作总表_v3.csv，由 build-catalog 解析，不在此文件。
 */

export interface ExerciseMeta {
  workingMuscleZh?: string | null
  workingMuscleEn?: string | null
  postureZh?: string | null
  postureEn?: string | null
}

export const EXERCISE_META: Record<string, ExerciseMeta> = {
  // ── 膝（K1–K11）──
  quad_set: { workingMuscleZh: '大腿前侧', workingMuscleEn: 'Front thigh (quadriceps)', postureZh: '仰卧', postureEn: 'Supine' },
  slr: { workingMuscleZh: '大腿前侧 + 髋前', workingMuscleEn: 'Front thigh + hip flexors', postureZh: '仰卧', postureEn: 'Supine' },
  heel_slide: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '仰卧', postureEn: 'Supine' },
  ankle_pumps: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '仰卧 / 坐', postureEn: 'Supine / Seated' },
  terminal_knee_extension: { workingMuscleZh: '大腿前侧（内侧）', workingMuscleEn: 'Front thigh (inner / VMO)', postureZh: '仰卧', postureEn: 'Supine' },
  seated_knee_extension: { workingMuscleZh: '大腿前侧', workingMuscleEn: 'Front thigh (quadriceps)', postureZh: '坐', postureEn: 'Seated' },
  heel_raise: { workingMuscleZh: '小腿（腓肠肌）', workingMuscleEn: 'Calf (gastrocnemius)', postureZh: '站', postureEn: 'Standing' },
  mini_squat: { workingMuscleZh: '大腿前侧（闭链）', workingMuscleEn: 'Front thigh (closed-chain)', postureZh: '站', postureEn: 'Standing' },
  standing_hamstring_curl: { workingMuscleZh: '大腿后侧（腘绳肌）', workingMuscleEn: 'Back thigh (hamstrings)', postureZh: '站', postureEn: 'Standing' },
  forward_lunge: { workingMuscleZh: '大腿前侧 + 臀（闭链）', workingMuscleEn: 'Front thigh + glutes (closed-chain)', postureZh: '站', postureEn: 'Standing' },
  sl_balance: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站', postureEn: 'Standing' },

  // ── 肩（S1–S17）──
  pendulum_circular: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站（前倾）', postureEn: 'Standing (forward lean)' },
  pendulum_forward_backward: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站（前倾）', postureEn: 'Standing (forward lean)' },
  pendulum_side_to_side: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站（前倾）', postureEn: 'Standing (forward lean)' },
  elbow_rom: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '坐 / 站', postureEn: 'Seated / Standing' },
  shoulder_circles: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站', postureEn: 'Standing' },
  scap_retraction: { workingMuscleZh: '肩胛后缩肌', workingMuscleEn: 'Scapular retractors', postureZh: '坐 / 站', postureEn: 'Seated / Standing' },
  shrug: { workingMuscleZh: '上斜方肌', workingMuscleEn: 'Upper trapezius', postureZh: '坐 / 站', postureEn: 'Seated / Standing' },
  flexion_rom: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '仰卧 / 站', postureEn: 'Supine / Standing' },
  abduction_rom: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '仰卧 / 站', postureEn: 'Supine / Standing' },
  supine_stick_assisted_external_rotation: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '仰卧', postureEn: 'Supine' },
  internal_rotation_rom: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站', postureEn: 'Standing' },
  wall_climbing_forward: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站（对墙）', postureEn: 'Standing (facing wall)' },
  wall_climbing_side: { workingMuscleZh: null, workingMuscleEn: null, postureZh: '站（侧墙）', postureEn: 'Standing (side to wall)' },
  strength_flexion: { workingMuscleZh: '三角肌前束', workingMuscleEn: 'Anterior deltoid', postureZh: '站', postureEn: 'Standing' },
  strength_abduction: { workingMuscleZh: '三角肌中束 + 冈上肌', workingMuscleEn: 'Middle deltoid + supraspinatus', postureZh: '站', postureEn: 'Standing' },
  strength_internal_rotation: { workingMuscleZh: '肩袖（内旋）', workingMuscleEn: 'Rotator cuff (internal rotators)', postureZh: '站', postureEn: 'Standing' },
  strength_external_rotation: { workingMuscleZh: '肩袖（外旋）', workingMuscleEn: 'Rotator cuff (external rotators)', postureZh: '站', postureEn: 'Standing' },
}
