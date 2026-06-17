/**
 * 计划级双语元数据（手工审定）
 *
 * 这里只放「需要翻译/无法从双语 CSV 直接取得」的计划级信息：
 *   - 变体标签、总周期、来源、免责声明
 *   - 核心方向禁忌（安全红线，逐条审定中英文）
 *   - 阶段目标 / 阶段注意 / 进阶·回归标准（计划总表只有中文，这里补英文）
 *
 * 逐动作的频次/组次/ROM目标/范围限制/代偿/AI方向已在
 * `计划-动作明细-最终.csv` 双语齐全，由 build-catalog 解析，不在此文件。
 *
 * 免责声明按品牌去医疗化约定：用户可见文案不出现「医疗/康复/治疗/术后/手术」等词
 * （连否认句也不写），统一用「专业人员」「训练」「恢复」等中性表述。
 * 用户可见字段（contraindication / 各阶段 goals·precaution）不出现手术、术后、
 * 修补/重建/置换/融合、移植腱、入路、器械专名等医疗 meta；保留动作方向与安全含义。
 */

export interface PhaseMeta {
  nameZh: string
  nameEn: string
  weekLabel: string
  startWeek: number | null
  endWeek: number | null
  goalsZh: string
  goalsEn: string
  precautionZh?: string
  precautionEn?: string
  progressionZh?: string
  progressionEn?: string
}

export interface PlanMeta {
  id: string // = variantGroup，对应 CSV 的 计划ID
  bodyPart: string // 枚举码
  variantLabelZh: string
  variantLabelEn: string
  totalWeeks: number
  sourceRef: string
  contraindication: {
    movementZh: string
    movementEn: string
    noteZh: string
    noteEn: string
  }
  phases: PhaseMeta[]
}

// 统一中性免责声明（中英），所有计划共用
export const DISCLAIMER_ZH =
  '本内容为通用训练参考，不能替代专业人员的个体化指导。请在专业人员许可的范围内、无痛、循序渐进地进行；如出现不适请立即停止并咨询专业人员。'
export const DISCLAIMER_EN =
  'This is general training guidance. It does not replace individualized guidance from a qualified professional. Train only within the range your professional allows, keeping it pain-free and progressive; stop immediately and consult a professional if you feel unwell.'

export const PLAN_META: PlanMeta[] = [
  // ───────────────────────── 1. ACL 重建 ─────────────────────────
  {
    id: 'acl-reconstruction',
    bodyPart: 'KNEE',
    variantLabelZh: '自体（基线）/ 异体（整体后移约4–6周，进阶更保守）',
    variantLabelEn: 'Autograft (baseline) / Allograft (timeline shifted ~4–6 weeks later, more conservative)',
    totalWeeks: 24,
    sourceRef: 'MOON · MGH/BWH · JOSPT 2017 膝CPG · ACL-SPORTS',
    contraindication: {
      movementZh: '保护膝完全伸直；早期避免急转、旋扭、急停变向',
      movementEn: 'Protect full knee extension; avoid twisting, pivoting and cutting early on',
      noteZh: '保护伸直方向；坐姿伸膝起步不做 → 约6周起仅 90–45° → 约12周后加近伸直；前12周避免抗阻勾腿；早期避免急转 / 旋扭 / 急停变向。',
      noteEn: 'Protect extension. Seated knee extension: none at start → 90–45° only from ~week 6 → add near-extension after ~week 12. Avoid resisted hamstring curls in the first 12 weeks. Avoid twisting / pivoting / sudden cutting early.',
    },
    phases: [
      {
        nameZh: 'I 起步期', nameEn: 'Phase I Immediate', weekLabel: '0–2周', startWeek: 0, endWeek: 2,
        goalsZh: '完全伸直0°、屈膝约90°、消肿、激活股四头、直腿抬高无伸直滞后',
        goalsEn: 'Full extension 0°, knee flexion ~90°, reduce swelling, activate the quadriceps, straight-leg raise without extension lag',
        precautionZh: '膝下不长时间垫高（防伸不直）；避免抗阻勾腿',
        precautionEn: 'Do not prop the knee up for long (avoid losing extension); avoid resisted curls',
        progressionZh: '进阶：完全伸直 + 直腿抬高无滞后 + 屈膝≥90° + 肿胀可控',
        progressionEn: 'Advance when: full extension + SLR without lag + knee flexion ≥90° + swelling controlled',
      },
      {
        nameZh: 'II 活动度与早期力量', nameEn: 'Phase II ROM & Early Strength', weekLabel: '3–5周', startWeek: 3, endWeek: 5,
        goalsZh: '维持完全伸直、屈膝与对侧差≤10°、步态正常化逐步脱拐',
        goalsEn: 'Maintain full extension, knee flexion within 10° of the other side, normalize gait and gradually wean off crutches',
        precautionZh: '坐姿伸膝约6周起仅 90→45°；优先负重支撑类动作',
        precautionEn: 'Seated knee extension only 90→45° from ~week 6; prioritize weight-bearing supported work',
        progressionZh: '进阶：屈膝差≤10° + 正常步态无跛 + 无明显肿胀',
        progressionEn: 'Advance when: flexion within 10° + normal gait without limp + no notable swelling',
      },
      {
        nameZh: 'III 力量与控制', nameEn: 'Phase III Strength & Control', weekLabel: '6–8周', startWeek: 6, endWeek: 8,
        goalsZh: '恢复全活动度、8周起椭圆机/水中慢跑、单腿力量起步',
        goalsEn: 'Restore full range of motion, start elliptical / aquatic jogging from week 8, begin single-leg strength',
        precautionZh: '12周内避免抗阻勾腿；仍避免急转变向',
        precautionEn: 'Avoid resisted curls within 12 weeks; still avoid twisting/cutting',
        progressionZh: '进阶：全活动度 + 单腿微蹲控制良好 + 无打软腿',
        progressionEn: 'Advance when: full ROM + good single-leg squat control + no giving-way',
      },
      {
        nameZh: 'IV 过渡期', nameEn: 'Phase IV Transition', weekLabel: '9–12周', startWeek: 9, endWeek: 12,
        goalsZh: '亚极量专项；大腿前/后/臀力量达对侧>80%',
        goalsEn: 'Sub-maximal sport-specific work; thigh front/back and glute strength reach >80% of the other side',
        precautionZh: '仍不做接近伸直的高负荷伸膝；无专业人员许可不做跳跃急停',
        precautionEn: 'Still no high-load knee extension near full extension; no jumping/sudden stops without professional clearance',
        progressionZh: '进阶：力量指数>80% + 功能问卷达标',
        progressionEn: 'Advance when: strength index >80% + functional questionnaire passed',
      },
      {
        nameZh: 'V 早期回归活动', nameEn: 'Phase V Early Return', weekLabel: '3–5月', startWeek: 13, endWeek: 21,
        goalsZh: '启动跑步（功能测评>80%）、增强式起步、力量指数与单腿跳达对侧约90%',
        goalsEn: 'Start running (functional tests >80%), begin plyometrics, strength index and single-leg hop reach ~90% of the other side',
        progressionZh: '跑走计划 / 双腿→单腿增强式；启动跑步需功能测评>80%、指数与单腿跳达对侧约90%',
        progressionEn: 'Walk-run program / double- to single-leg plyometrics; running requires functional tests >80% and index & single-leg hop ~90% of the other side',
      },
      {
        nameZh: 'VI 回归运动', nameEn: 'Phase VI Return to Sport', weekLabel: '≥9月（变向/对抗运动）', startWeek: 39, endWeek: null,
        goalsZh: '硬切/枢轴约7–9月、完整比赛9–12月',
        goalsEn: 'Hard cutting / pivoting at ~7–9 months, full competition at 9–12 months',
        progressionZh: '回归须同时满足：≥9个月（尤其变向/对抗运动）+ 对称指数≥90%（最终95%）+ 四项单腿跳患侧≥对侧90% + 心理量表≥90 + 无打软腿/肿胀。注：过早回归二次损伤风险显著升高，时间是独立保护因素。',
        progressionEn: 'Return requires ALL of: ≥9 months (especially for cutting/contact sport) + limb symmetry index ≥90% (final 95%) + four single-leg hop tests ≥90% of the other side + psychological readiness ≥90 + no giving-way/swelling. Note: returning too early markedly raises re-injury risk; time is an independent protective factor.',
      },
    ],
  },

  // ───────────────────────── 2. 肩袖修补 ─────────────────────────
  {
    id: 'rotator-cuff-repair',
    bodyPart: 'SHOULDER',
    variantLabelZh: '小中型撕裂（基线）/ 大-巨大型（整体后移6–8周：前6周保护下被动，主动活动约6周，力量约12周）',
    variantLabelEn: 'Small/medium tear (baseline) / Large-massive tear (shifted 6–8 weeks later: protected passive for first 6 weeks, AROM ~week 6, strengthening ~week 12)',
    totalWeeks: 24,
    sourceRef: 'ASES/ASSET 共识(Thigpen 2016) · AAOS 2019 · MGH',
    contraindication: {
      movementZh: '怕「主动抬」：起步避免主动外展 / 主动抬举手臂；早期不撑手负重',
      movementEn: 'Beware active lifting: avoid active abduction / actively raising the arm at the start; no early weight-bearing through the hand',
      noteZh: '起步避免主动外展 / 主动抬举手臂；早期避免提物、手撑负重；有负荷力量不早于约12周。',
      noteEn: 'Avoid active abduction / active arm raising at the start; avoid lifting or weight-bearing through the hand early; loaded strengthening no earlier than ~week 12.',
    },
    phases: [
      {
        nameZh: 'I 即刻', nameEn: 'Phase I Immediate', weekLabel: '0–3周', startWeek: 0, endWeek: 3,
        goalsZh: '温和保护、被动前屈渐增至90°、肩胛激活',
        goalsEn: 'Gentle protection, increase passive forward flexion to 90°, activate the scapula',
        precautionZh: '避免主动 / 助力主动活动；避免提物、手撑负重',
        precautionEn: 'Avoid active / active-assisted motion; avoid lifting or weight-bearing through the hand',
      },
      {
        nameZh: 'II 中期', nameEn: 'Phase II Intermediate', weekLabel: '4–6周', startWeek: 4, endWeek: 6,
        goalsZh: '维持被动活动度、开始助力主动活动',
        goalsEn: 'Maintain passive range, begin active-assisted motion',
        precautionZh: '仍避免提物',
        precautionEn: 'Still avoid lifting',
      },
      {
        nameZh: 'III 主动起步', nameEn: 'Phase III Active', weekLabel: '7–8周', startWeek: 7, endWeek: 8,
        goalsZh: '启动主动活动、逐步减少护肩带使用',
        goalsEn: 'Begin active range of motion, gradually reduce use of the arm support',
        precautionZh: '避免提重物（约>4.5kg）',
        precautionEn: 'Avoid lifting heavy objects (over ~4.5 kg)',
      },
      {
        nameZh: 'IV–V 过渡', nameEn: 'Phase IV–V Transition', weekLabel: '9–12周', startWeek: 9, endWeek: 12,
        goalsZh: '恢复全被动 + 主动活动度',
        goalsEn: 'Restore full passive + active range of motion',
        precautionZh: '仍避免有负荷力量',
        precautionEn: 'Still avoid loaded strengthening',
      },
      {
        nameZh: 'VI 力量', nameEn: 'Phase VI Strengthening', weekLabel: '13–16周', startWeek: 13, endWeek: 16,
        goalsZh: '经专业人员批准后启动肩部力量',
        goalsEn: 'Begin shoulder strengthening after professional clearance',
        precautionZh: '需专业人员放行',
        precautionEn: 'Requires professional clearance',
      },
      {
        nameZh: 'VII 回归', nameEn: 'Phase VII Return', weekLabel: '4–6月', startWeek: 17, endWeek: 26,
        goalsZh: '回归剧烈活动 / 专项',
        goalsEn: 'Return to vigorous activity / sport-specific training',
        progressionZh: '专项进阶；个体化',
        progressionEn: 'Sport-specific progression; individualized',
      },
    ],
  },

  // ───────────────────────── 3. Bankart / 前向不稳 ─────────────────────────
  {
    id: 'shoulder-instability',
    bodyPart: 'SHOULDER',
    variantLabelZh: '前向 Bankart（基线）；Latarjet / 开放 / 后向不稳另议',
    variantLabelEn: 'Anterior Bankart (baseline); Latarjet / open / posterior instability handled separately',
    totalWeeks: 20,
    sourceRef: 'BWH 关节镜前向稳定(Carlson/Millett/Wilcox)',
    contraindication: {
      movementZh: '怕「外展 + 外旋」组合：起步避免该组合；前4个月避免投掷与过头发力',
      movementEn: 'Beware the abduction + external-rotation combination: avoid it at the start; no throwing or overhead power for the first 4 months',
      noteZh: '起步避免「外展 + 外旋」组合；外旋按周逐步放开；前4个月避免投掷与过头发力。',
      noteEn: 'Avoid the abduction + external-rotation combination at the start; release external rotation gradually week by week; no throwing or overhead power for the first 4 months.',
    },
    phases: [
      {
        nameZh: 'I 即刻', nameEn: 'Phase I Immediate', weekLabel: '0–3周', startWeek: 0, endWeek: 3,
        goalsZh: '温和保护、缓解不适、肩胛功能',
        goalsEn: 'Gentle protection, ease discomfort, restore scapular function',
        precautionZh: '避免「外展 + 外旋」组合、避免主动活动、避免提物；被动前屈<90°、外旋<20°',
        precautionEn: 'Avoid the abduction+ER combination, avoid active motion, avoid lifting; passive flexion <90°, external rotation <20°',
      },
      {
        nameZh: 'II 被动', nameEn: 'Phase II Passive ROM', weekLabel: '4–5周', startWeek: 4, endWeek: 5,
        goalsZh: '渐增被动活动度',
        goalsEn: 'Gradually increase passive range of motion',
        precautionZh: '被动外旋到约45°（肩胛面及90°外展位）',
        precautionEn: 'Passive external rotation to ~45° (scapular plane and at 90° abduction)',
      },
      {
        nameZh: 'III 主动', nameEn: 'Phase III Active', weekLabel: '6–8周', startWeek: 6, endWeek: 8,
        goalsZh: '全主动活动度、日常独立',
        goalsEn: 'Full active range of motion, independent in daily activities',
        precautionZh: '外旋到50–65°（90°外展位<75°）；避免俯卧撑 / 胸飞鸟',
        precautionEn: 'External rotation to 50–65° (<75° at 90° abduction); avoid push-ups / chest flys',
      },
      {
        nameZh: 'IV 力量', nameEn: 'Phase IV Strengthening', weekLabel: '8–12周', startWeek: 8, endWeek: 12,
        goalsZh: '正常化肌力 / 稳定',
        goalsEn: 'Normalize strength / stability',
        precautionZh: '9–11周外旋接近全幅；避免激进的过头加压',
        precautionEn: 'External rotation near-full by weeks 9–11; no aggressive overhead loading',
      },
      {
        nameZh: 'V 回归', nameEn: 'Phase V Return', weekLabel: '12–20周', startWeek: 12, endWeek: 20,
        goalsZh: '渐进回归工作 / 运动',
        goalsEn: 'Gradual return to work / sport',
        progressionZh: '专项进阶；4个月前禁投掷与过头发力；回归需专业人员放行 + 无不稳征',
        progressionEn: 'Sport-specific progression; no throwing or overhead power before 4 months; return requires professional clearance + no signs of instability',
      },
    ],
  },

  // ───────────────────────── 4. 全髋置换 THA ─────────────────────────
  {
    id: 'total-hip-arthroplasty',
    bodyPart: 'HIP',
    variantLabelZh: '后入路 / 前入路（禁忌方向相反）',
    variantLabelEn: 'Posterior approach / Anterior approach (opposite precaution directions)',
    totalWeeks: 16,
    sourceRef: 'Brigham THA 2022 · OSU THA CPG 2022 · HSS',
    contraindication: {
      movementZh: '按个人情况定方向：一类避免「屈髋>90° + 内收过中立 + 内旋」；另一类避免「过伸 + 外旋」；以专业人员指导为准',
      movementEn: 'Direction depends on your situation: one pattern avoids hip flexion >90° + adduction past midline + internal rotation; the other avoids extension past neutral + external rotation; follow your professional’s guidance',
      noteZh: '一类：避免屈髋>90°、内收过中立、内旋；另一类：避免过伸、外旋、桥式 / 俯卧；具体禁忌方向以专业人员指导为准。',
      noteEn: 'One pattern: avoid hip flexion >90°, adduction past midline, internal rotation. The other: avoid extension past neutral, external rotation, bridging / prone. Confirm your precaution direction with your professional.',
    },
    phases: [
      {
        nameZh: 'I 即刻', nameEn: 'Phase I Immediate', weekLabel: '0–3天', startWeek: 0, endWeek: 1,
        goalsZh: '独立翻身 / 转移、宣教、助行器步态',
        goalsEn: 'Independent rolling / transfers, education, walker gait',
        precautionZh: '多可在耐受范围内负重；遵循个人禁忌方向',
        precautionEn: 'Weight-bearing as tolerated for most; follow your personal precautions',
      },
      {
        nameZh: 'II 活动', nameEn: 'Phase II Mobility', weekLabel: '1–6周', startWeek: 1, endWeek: 6,
        goalsZh: '髋外展 / 伸髋力量、步态正常化、脱拐',
        goalsEn: 'Hip abduction / extension strength, normalize gait, wean off crutches',
        precautionZh: '2–3周脱拐；遵循个人禁忌方向',
        precautionEn: 'Off crutches by weeks 2–3; follow your personal precautions',
      },
      {
        nameZh: 'III 中间', nameEn: 'Phase III Intermediate', weekLabel: '6–12周', startWeek: 6, endWeek: 12,
        goalsZh: '渐进髋外展肌力、单腿稳定',
        goalsEn: 'Progressive hip-abductor strength, single-leg stability',
        precautionZh: '桥式视个人禁忌方向而定，必要时避免完整桥式',
        precautionEn: 'Bridging depends on your precaution direction; avoid full bridging if indicated',
        progressionZh: '下肢肌力达 4+/5',
        progressionEn: 'Lower-limb strength reaches 4+/5',
      },
      {
        nameZh: 'IV 回归', nameEn: 'Phase IV Return', weekLabel: '12–16周', startWeek: 12, endWeek: 16,
        goalsZh: '低冲击活动（游泳 / 骑车 / 高尔夫）',
        goalsEn: 'Low-impact activity (swimming / cycling / golf)',
        precautionZh: '一般不鼓励跑跳',
        precautionEn: 'Running and jumping are generally discouraged',
        progressionZh: '进阶门槛：对称指数≥95%、腘/股比≥66%、无跛、低冲击无痛；高冲击需专业人员放行',
        progressionEn: 'Progression thresholds: limb symmetry index ≥95%, hamstring/quad ratio ≥66%, no limp, low-impact pain-free; high-impact requires professional clearance',
      },
    ],
  },

  // ───────────────────────── 5. UCL 重建 ─────────────────────────
  {
    id: 'ucl-reconstruction',
    bodyPart: 'ELBOW',
    variantLabelZh: '重建（基线）；Internal Brace 修补回归更快，投掷者完全回归常需9–12个月',
    variantLabelEn: 'Reconstruction (baseline); Internal Brace repair returns faster; throwers usually need 9–12 months for full return',
    totalWeeks: 16,
    sourceRef: 'MGH UCL · Andrews/Wilk · JOSPT 2019',
    contraindication: {
      movementZh: '怕「外翻」：严格避免任何外翻应力；早期不做用力末端被动牵拉',
      movementEn: 'Beware valgus: strictly avoid any valgus stress; no forceful end-range passive stretching early',
      noteZh: '怕外翻方向：严格避免任何外翻应力；早期不做用力末端被动牵拉；护具角度按周开放。',
      noteEn: 'Beware the valgus direction: strictly avoid any valgus stress; no forceful end-range passive stretching early; the support opens up week by week.',
    },
    phases: [
      {
        nameZh: 'I 即刻保护', nameEn: 'Phase I Immediate', weekLabel: '0–3周', startWeek: 0, endWeek: 3,
        goalsZh: '温和保护、维持腕 / 手 / 肩活动',
        goalsEn: 'Gentle protection, maintain wrist / hand / shoulder motion',
        precautionZh: '护具：第1周固定90° → 第2周25–100° → 第3周15–115°；严格避免外翻',
        precautionEn: 'Support: week 1 fixed at 90° → week 2 25–100° → week 3 15–115°; strictly avoid valgus',
      },
      {
        nameZh: 'II 中期ROM', nameEn: 'Phase II ROM', weekLabel: '4–7周', startWeek: 4, endWeek: 7,
        goalsZh: '5–6周达全幅活动度、轻强化',
        goalsEn: 'Reach full range by weeks 5–6, light strengthening',
        precautionZh: '仍避免外翻；不做用力末端牵拉',
        precautionEn: 'Still avoid valgus; no forceful end-range stretching',
      },
      {
        nameZh: 'III 强化', nameEn: 'Phase III Strengthening', weekLabel: '8–14周', startWeek: 8, endWeek: 14,
        goalsZh: '全幅无痛、引入双手增强式',
        goalsEn: 'Full pain-free range, introduce two-handed plyometrics',
      },
      {
        nameZh: 'IV 投掷准备', nameEn: 'Phase IV Throwing Prep', weekLabel: '约14–16周', startWeek: 14, endWeek: 16,
        goalsZh: '准备间歇投掷',
        goalsEn: 'Prepare for an interval throwing program',
        progressionZh: '双手增强式12周（6–8lb）→单手14周；间歇投掷约16周启动',
        progressionEn: 'Two-handed plyometrics week 12 (6–8 lb) → single-hand week 14; interval throwing starts ~week 16',
      },
      {
        nameZh: 'V 回归', nameEn: 'Phase V Return', weekLabel: '约16周+', startWeek: 16, endWeek: null,
        goalsZh: '渐进竞技回归',
        goalsEn: 'Gradual return to competition',
        progressionZh: '专项；投手完全回归约9–12月',
        progressionEn: 'Sport-specific; pitchers fully return at ~9–12 months',
      },
    ],
  },

  // ───────────────────────── 6. 腕关节镜 / TFCC ─────────────────────────
  {
    id: 'wrist-arthroscopy',
    bodyPart: 'WRIST',
    variantLabelZh: '关节镜清理（不限旋转、较快）/ TFCC修补（前约4周限前臂旋转，4–6周渐放开）',
    variantLabelEn: 'Arthroscopic debridement (rotation unrestricted, faster) / TFCC repair (forearm rotation limited for ~4 weeks, gradually released by weeks 4–6)',
    totalWeeks: 12,
    sourceRef: 'OHSU · UW Health/TCOMN TFCC · AAOS',
    contraindication: {
      movementZh: '怕「前臂旋转」：前约4周严格限制前臂旋转；避免小指侧负荷',
      movementEn: 'Beware forearm rotation: strictly limit it for ~4 weeks; avoid little-finger-side loading',
      noteZh: '前约4周以护具严格限制前臂旋转；避免小指侧负荷。',
      noteEn: 'Strictly limit forearm rotation with a support for ~4 weeks; avoid little-finger-side loading.',
    },
    phases: [
      {
        nameZh: 'I 早期', nameEn: 'Phase I Early', weekLabel: '0–2周', startWeek: 0, endWeek: 2,
        goalsZh: '消肿、保持手指灵活',
        goalsEn: 'Reduce swelling, keep fingers mobile',
        precautionZh: '护腕；必要时用限制旋转的护具',
        precautionEn: 'Wrist support; use a rotation-limiting support if needed',
      },
      {
        nameZh: 'II ROM', nameEn: 'Phase II ROM', weekLabel: '2–6周', startWeek: 2, endWeek: 6,
        goalsZh: '腕活动度、握力起步（暂不强化）',
        goalsEn: 'Wrist range of motion, begin grip (no strengthening yet)',
        precautionZh: '旋转严格限至约4周、4–6周渐进放开；第6周前不做力量强化',
        precautionEn: 'Rotation strictly limited to ~week 4, released gradually weeks 4–6; no strengthening before week 6',
      },
      {
        nameZh: 'III 强化', nameEn: 'Phase III Strengthening', weekLabel: '6–12周', startWeek: 6, endWeek: 12,
        goalsZh: '全活动度、渐进力量',
        goalsEn: 'Full range of motion, progressive strengthening',
        precautionZh: '末端用力旋转推迟',
        precautionEn: 'Delay forceful end-range rotation',
      },
    ],
  },

  // ───────────────────────── 7. ACDF ─────────────────────────
  {
    id: 'acdf',
    bodyPart: 'NECK',
    variantLabelZh: '前路 ACDF（基线）；后路怕屈曲牵张，方向相反、需单独建模',
    variantLabelEn: 'Anterior ACDF (baseline); the posterior approach guards flexion-distraction (opposite direction) and is modeled separately',
    totalWeeks: 24,
    sourceRef: 'OSU ACDF 2021 · JOSPT 2017 颈CPG · AOSpine',
    contraindication: {
      movementZh: '怕「后伸」：避免颈部过度后伸 / 大幅旋转 / 被动牵伸；早期提重受限、避免过头举',
      movementEn: 'Beware extension: avoid excessive neck extension / large rotation / passive stretching; limited lifting early and no overhead lifting',
      noteZh: '怕后伸方向：避免颈部过度后伸 / 大幅旋转 / 被动牵伸；早期提重受限（0–6周<约4.5kg、3月前推拉<约9kg）、避免过头举；颈部护具按专业人员安排，约6–12周内停用。',
      noteEn: 'Beware the extension direction: avoid excessive neck extension / large rotation / passive stretching; limited lifting early (<~4.5 kg for weeks 0–6, push/pull <~9 kg before 3 months), no overhead lifting; neck support per the professional, discontinued within ~6–12 weeks.',
    },
    phases: [
      {
        nameZh: 'I 保护', nameEn: 'Phase I Protection', weekLabel: '0–4周', startWeek: 0, endWeek: 4,
        goalsZh: '缓解不适、温和保护、远端活动',
        goalsEn: 'Ease discomfort, gentle protection, distal motion',
        precautionZh: '避免后伸 / 大幅旋转 / 提重；颈部护具按安排；正式规律训练一般4–6周才开始',
        precautionEn: 'Avoid extension / large rotation / lifting; neck support as arranged; formal regular training usually starts at weeks 4–6',
      },
      {
        nameZh: 'II 早期强化', nameEn: 'Phase II Early Strength', weekLabel: '4–8周', startWeek: 4, endWeek: 8,
        goalsZh: '颈深屈肌、上肢起步',
        goalsEn: 'Deep neck flexors, begin upper-limb work',
        precautionZh: '上肢过头动作8周后才开始；颈等长<50%用力',
        precautionEn: 'Overhead arm motion only after week 8; cervical isometrics <50% effort',
      },
      {
        nameZh: 'III 进阶', nameEn: 'Phase III Advanced', weekLabel: '8–10周+', startWeek: 8, endWeek: 12,
        goalsZh: '颈稳定、渐进抗阻',
        goalsEn: 'Neck stability, progressive resistance',
        precautionZh: '颈四向活动 0–3月仅轻柔、避免末端牵伸；跑步 / 接触性运动6月后',
        precautionEn: 'Four-way neck motion gentle only for 0–3 months, avoid end-range stretching; running / contact sport after 6 months',
      },
    ],
  },

  // ───────────────────────── 8. 腰椎间盘切除 ─────────────────────────
  {
    id: 'lumbar-microdiscectomy',
    bodyPart: 'LUMBAR',
    variantLabelZh: '椎间盘切除（基线）；融合更严（提重到12周、12周内禁冲击）需单独建模',
    variantLabelEn: 'Discectomy (baseline); fusion is stricter (lifting restricted to 12 weeks, no impact within 12 weeks) and modeled separately',
    totalWeeks: 8,
    sourceRef: 'Axis Spine Microdiscectomy · WD Hospital · JOSPT 2021 LBP CPG',
    contraindication: {
      movementZh: 'BLT：避免弯腰（Bending）/ 提重（Lifting）/ 扭转（Twisting）；翻身时整体滚动下床；单次久坐受限',
      movementEn: 'BLT: avoid Bending / Lifting / Twisting; log-roll to get in and out of bed; limit prolonged sitting',
      noteZh: 'BLT：避免弯腰 / 提重 / 扭转；翻身时整体滚动下床；单次坐姿≤30分（首周建议15–20分）；早期提重受限（0–2周<约6.8kg）。',
      noteEn: 'BLT: avoid bending / lifting / twisting; log-roll to get in and out of bed; sit ≤30 min at a time (15–20 min in the first week); limited lifting early (<~6.8 kg for weeks 0–2).',
    },
    phases: [
      {
        nameZh: 'I', nameEn: 'Phase I', weekLabel: '0–2周', startWeek: 0, endWeek: 2,
        goalsZh: '温和保护、轻柔活动、步行',
        goalsEn: 'Gentle protection, gentle activity, walking',
        precautionZh: '提重0–2周<约6.8kg；避免弯腰扭转；坐≤30分',
        precautionEn: 'Lifting <~6.8 kg for weeks 0–2; avoid bending/twisting; sit ≤30 min',
      },
      {
        nameZh: 'II', nameEn: 'Phase II', weekLabel: '2–6周', startWeek: 2, endWeek: 6,
        goalsZh: '核心稳定、渐进力量、恢复伸展活动度',
        goalsEn: 'Core stability, progressive strength, restore extension range',
        precautionZh: '保持腰椎中立；膝以下弯腰扭转避免；0–4周恢复腰椎伸展活动度',
        precautionEn: 'Keep the lumbar spine neutral; avoid bending/twisting from the low back; restore lumbar extension range in weeks 0–4',
        progressionZh: '提重从约6.8kg渐进、6周解除',
        progressionEn: 'Lifting progresses from ~6.8 kg, restrictions lifted at week 6',
      },
      {
        nameZh: 'III', nameEn: 'Phase III', weekLabel: '6–8周', startWeek: 6, endWeek: 8,
        goalsZh: '解除多数限制、回归活动',
        goalsEn: 'Lift most restrictions, return to activity',
        progressionZh: '进阶 + 有氧：游泳 / 椭圆6周、跑步 / 球类8–12周',
        progressionEn: 'Progression + aerobic: swimming / elliptical at 6 weeks, running / ball sports at 8–12 weeks',
      },
    ],
  },

  // ───────────────────────── 9. 外侧踝 / Broström ─────────────────────────
  {
    id: 'lateral-ankle-stabilization',
    bodyPart: 'ANKLE',
    variantLabelZh: 'Internal Brace 加速版（第3天靴内负重、4周全主动活动、约14周跑跳）/ 传统版（0–2周非负重、内翻回避至约6周、扭转至约12周）',
    variantLabelEn: 'Internal Brace accelerated (boot weight-bearing day 3, full AROM by week 4, running/jumping ~week 14) / Traditional (non-weight-bearing weeks 0–2, avoid inversion to ~week 6, twisting to ~week 12)',
    totalWeeks: 24,
    sourceRef: 'MGH Broström · BWH Modified Broström-Gould · JOSPT 2021 踝CPG · IJSPT',
    contraindication: {
      movementZh: '怕「内翻 + 跖屈牵拉」：严格避免内翻和跖屈方向牵拉；早期避免主动内翻抗阻',
      movementEn: 'Beware inversion + plantarflexion stretch: strictly avoid inversion and plantarflexion-direction stretching; avoid active resisted inversion early',
      noteZh: '怕内翻 + 跖屈牵拉方向：严格避免内翻和跖屈方向牵拉；早期避免主动内翻抗阻；约6周前不做踝部被动牵伸与手法。',
      noteEn: 'Beware the inversion + plantarflexion-stretch direction: strictly avoid inversion and plantarflexion-direction stretching; avoid active resisted inversion early; no passive ankle stretching or manual work before ~week 6.',
    },
    phases: [
      {
        nameZh: 'I 保护', nameEn: 'Phase I Protection', weekLabel: '0–6周', startWeek: 0, endWeek: 6,
        goalsZh: '温和保护、消肿、维持邻近活动',
        goalsEn: 'Gentle protection, reduce swelling, maintain adjacent motion',
        precautionZh: '避免内翻、避免跖屈牵拉、约6周前避免被动手法；负重循序渐进',
        precautionEn: 'Avoid inversion, avoid plantarflexion stretch, avoid passive manual work before ~week 6; progress weight-bearing gradually',
      },
      {
        nameZh: 'II ROM/强化', nameEn: 'Phase II ROM/Strength', weekLabel: '4–8周', startWeek: 4, endWeek: 8,
        goalsZh: '可耐受负重、外翻力量、平衡起步',
        goalsEn: 'Weight-bearing as tolerated, eversion strength, begin balance',
        precautionZh: '转普通鞋 + 护踝；内翻方向约6周后逐步开放',
        precautionEn: 'Transition to regular shoes + ankle support; open the inversion direction gradually after ~week 6',
      },
      {
        nameZh: 'III 专项/回归', nameEn: 'Phase III Sport/Return', weekLabel: '8周–4/6月', startWeek: 8, endWeek: 24,
        goalsZh: '全活动度、专项、回归',
        goalsEn: 'Full range of motion, sport-specific work, return',
        progressionZh: '直线跑6–8周、变向8周起、回归14–16周；或直线跑约3月、回归4–6月需单腿跳≥健侧90%',
        progressionEn: 'Straight-line running 6–8 weeks, cutting from week 8, return at 14–16 weeks; or straight-line running ~3 months, return at 4–6 months requiring single-leg hop ≥90% of the other side',
      },
    ],
  },
]
