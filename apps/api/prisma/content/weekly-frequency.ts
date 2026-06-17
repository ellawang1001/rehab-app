/**
 * 每周训练次数（打卡排班用）。
 *
 * 复核规则（三档）：
 *  - 默认 7（每天）：活动度/ROM、等长、循环、钟摆/牵伸、平衡、姿势、神经滑动、
 *    颈/腰核心稳定、步行、手指/握力活动 —— 早中期康复主体，每天（常一天多次）做。
 *  - 4 次/周：闭链/自重下肢力量。
 *  - 3 次/周：器械/弹力带/负重抗阻（需恢复间隔）。
 *
 * 只列非每天的；其余动作一律 DEFAULT_WEEKLY_FREQUENCY = 7。
 * scheduledDays 由此推算：7→每天、4→[0,1,3,4]、3→[0,2,4]。
 */
export const DEFAULT_WEEKLY_FREQUENCY = 7

export const WEEKLY_FREQUENCY: Record<string, number> = {
  // —— 4 次/周：闭链 / 自重下肢力量 ——
  seated_knee_extension: 4,
  heel_raise: 4,
  mini_squat: 4,
  standing_hamstring_curl: 4,
  forward_lunge: 4,
  bridge: 4,
  standing_hip_abduction: 4,
  standing_hip_extension: 4,
  sit_to_stand_mini_squat: 4,
  step_up: 4,
  wall_squat: 4,

  // —— 3 次/周：器械 / 弹力带 / 负重抗阻 ——
  strength_flexion: 3,
  strength_abduction: 3,
  strength_internal_rotation: 3,
  strength_external_rotation: 3,
  biceps_triceps_strength: 3,
  cuff_scapular_stability: 3,
  thrower_s_ten: 3,
  wrist_stabilizer_strength: 3,
  peroneal_eversion_strength: 3,
  band_resisted_4_way: 3,
}
