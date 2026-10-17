/**
 * 内容构建脚本（仅开发期本地运行，不在部署链路）
 *
 * 解析 content-review/ 下已审定的双语 CSV + 本目录的 plan-meta / exercise-meta，
 * 产出自包含、可提交、部署安全的 `rehab-catalog.json`，供 seed-rehab.ts 灌库。
 *
 * 运行：  cd apps/api && npx tsx prisma/content/build-catalog.ts
 *
 * 之所以「先生成 JSON 再灌库」而非 seed 直接读 CSV：CSV 在仓库根 content-review/，
 * 不随 apps/api 部署；JSON 落在 apps/api 内，部署/CI 无需 content-review/ 即可灌库。
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { PLAN_META, DISCLAIMER_ZH, DISCLAIMER_EN } from './plan-meta.js'
import { EXERCISE_META } from './exercise-meta.js'
import { WEEKLY_FREQUENCY, DEFAULT_WEEKLY_FREQUENCY } from './weekly-frequency.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../../../../') // apps/api/prisma/content -> repo root
const CR = join(ROOT, 'content-review')
const LOTTIE_DIR = join(ROOT, 'spike', 'lottie')
const GIF_DIR = join(ROOT, 'spike', 'final')

// ── 最小 RFC4180 CSV 解析（支持引号内逗号/换行、"" 转义）──
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  // 去 BOM
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += c
    } else {
      if (c === '"') inQuotes = true
      else if (c === ',') { row.push(field); field = '' }
      else if (c === '\r') { /* skip */ }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else field += c
    }
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row) }
  return rows
}

function readCsvObjects(file: string): Record<string, string>[] {
  const rows = parseCsv(readFileSync(join(CR, file), 'utf8'))
  const header = rows[0].map((h) => h.trim())
  return rows.slice(1)
    .filter((r) => r.some((c) => c.trim() !== ''))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()])))
}

const PART_CODE: Record<string, string> = {
  Knee: 'KNEE', Shoulder: 'SHOULDER', Hip: 'HIP', Elbow: 'ELBOW',
  Wrist: 'WRIST', Neck: 'NECK', 'Lower Back': 'LUMBAR', Ankle: 'ANKLE',
}

// 阶段名归一化：去括注内容、去空白，用于把动作行匹配到 plan-meta 的阶段
function normPhase(s: string): string {
  return s.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '').trim()
}

// 把「组数×次数 / 保持时长」里中文剂量词转英文（数字/×/° 原样保留）
function dosingToEn(s: string): string {
  if (!s || s === '—') return s
  return s
    .replace(/几秒|数秒/g, 'a few seconds')
    .replace(/每天多次|多次\/日/g, 'several times/day').replace(/多次/g, 'several times')
    .replace(/慢次/g, ' slow reps').replace(/次\/日/g, ' reps/day').replace(/次/g, ' reps')
    .replace(/组/g, ' sets').replace(/\/侧/g, '/side').replace(/\/日/g, '/day')
    .replace(/分钟/g, ' min').replace(/分\/次/g, ' min/session').replace(/分/g, ' min')
    .replace(/秒/g, ' s').replace(/保持/g, 'hold ').replace(/到位停/g, 'hold ')
    .replace(/顶端/g, 'at top ').replace(/每级/g, 'per level ').replace(/级/g, ' levels')
    .replace(/每小时/g, 'hourly').replace(/每天多次|多次\/日|多次/g, 'several/day')
    .replace(/每天/g, 'daily').replace(/渐进/g, 'progressive').replace(/温和/g, 'gentle')
    .replace(/按动作/g, 'as per exercise').replace(/按计划/g, 'as programmed')
    .replace(/各体位/g, 'all positions').replace(/范围内/g, 'within range')
    .replace(/几秒/g, 'a few seconds').replace(/数秒/g, 'a few seconds')
    .replace(/\s+/g, ' ').trim()
}

function aiEvalNorm(s: string): string | null {
  if (!s) return null
  if (s.startsWith('是')) return 'yes'
  if (s.startsWith('部分')) return 'partial'
  if (s.startsWith('否')) return 'no'
  return null
}

function aiDirNorm(s: string): string | null {
  if (!s) return null
  if (s.includes('increasing')) return 'increasing'
  if (s.includes('decreasing')) return 'decreasing'
  if (s.includes('both')) return 'both'
  return null
}

// ── 1) 动作库（68）──
const exRows = readCsvObjects('动作总表_v3.csv')
const mapRows = readCsvObjects('动作-部位映射.csv')
const primaryPart: Record<string, string> = {}
for (const m of mapRows) {
  const id = m['通用动作ID']
  if (id && !primaryPart[id]) primaryPart[id] = PART_CODE[m['部位(英)']] ?? null as any
}

let missingMedia: string[] = []
const exercises = exRows.map((r) => {
  const id = r['通用动作ID']
  const meta = EXERCISE_META[id] ?? {}
  const hasLottie = existsSync(join(LOTTIE_DIR, `${id}.json`))
  const hasGif = existsSync(join(GIF_DIR, `${id}.gif`))
  if (!hasLottie) missingMedia.push(`lottie:${id}`)
  if (!hasGif) missingMedia.push(`gif:${id}`)
  return {
    id,
    nameZh: r['动作名(中)'], nameEn: r['动作名(英)'],
    type: 'REHAB',
    descriptionZh: r['动作描述(中)'], descriptionEn: r['动作描述(英)'],
    precautionZh: r['注意事项(中)'] || null, precautionEn: r['注意事项(英)'] || null,
    bodyPart: primaryPart[id] ?? null,
    workingMuscleZh: meta.workingMuscleZh ?? null, workingMuscleEn: meta.workingMuscleEn ?? null,
    postureZh: meta.postureZh ?? null, postureEn: meta.postureEn ?? null,
    lottieUrl: hasLottie ? `/uploads/lottie/${id}.json` : null,
    mediaUrl: hasGif ? `/uploads/${id}.gif` : null,
  }
})
const exerciseIds = new Set(exercises.map((e) => e.id))

// ── 2) 计划明细（按 计划ID 分组）──
const detRows = readCsvObjects('计划-动作明细-最终.csv')
const byPlan: Record<string, Record<string, string>[]> = {}
for (const r of detRows) {
  const pid = r['计划ID']
  ;(byPlan[pid] ??= []).push(r)
}

const unmatchedPhase: string[] = []
const unknownExercise: string[] = []

const plans = PLAN_META.map((pm) => {
  const rows = byPlan[pm.id] ?? []
  const nameZh = rows.find((r) => r['计划名(中)'])?.['计划名(中)'] ?? pm.id
  const nameEn = rows.find((r) => r['计划名(英)'])?.['计划名(英)'] ?? pm.id

  const phases = pm.phases.map((ph, idx) => ({
    sortOrder: idx,
    nameZh: ph.nameZh, nameEn: ph.nameEn,
    weekLabel: ph.weekLabel,
    startWeek: ph.startWeek, endWeek: ph.endWeek,
    goalsZh: ph.goalsZh, goalsEn: ph.goalsEn,
    precautionZh: ph.precautionZh ?? null, precautionEn: ph.precautionEn ?? null,
    progressionZh: ph.progressionZh ?? null, progressionEn: ph.progressionEn ?? null,
    _norm: normPhase(ph.nameZh),
    exercises: [] as any[],
  }))
  const phaseByNorm = new Map(phases.map((p) => [p._norm, p]))

  let sort = 0
  for (const r of rows) {
    const exId = r['动作ID']
    if (!exId || exId === '—') continue // 阶段说明行：跳过（RTS 文本已并入 plan-meta 进阶标准）
    if (!exerciseIds.has(exId)) { unknownExercise.push(`${pm.id}:${exId}`); continue }
    const ph = phaseByNorm.get(normPhase(r['阶段(中)']))
    if (!ph) unmatchedPhase.push(`${pm.id}:${r['阶段(中)']}`)
    const target = ph ?? phases[0]
    const setsReps = r['组数×次数'] || null
    const hold = r['保持时长'] && r['保持时长'] !== '—' ? r['保持时长'] : null
    target.exercises.push({
      exerciseId: exId,
      sortOrder: sort++,
      startWeek: target.startWeek ?? 0,
      endWeek: target.endWeek ?? pm.totalWeeks,
      dailyFrequencyZh: r['频次(中)'] || null,
      dailyFrequencyEn: r['频次(英)'] || null,
      setsRepsZh: setsReps,
      setsRepsEn: setsReps ? dosingToEn(setsReps) : null,
      holdZh: hold,
      holdEn: hold ? dosingToEn(hold) : null,
      romTargetZh: r['ROM角度目标(中)'] || null,
      romTargetEn: r['ROM角度目标(英)'] || null,
      rangeLimitZh: r['范围限制(中)'] || null,
      rangeLimitEn: r['范围限制(英)'] || null,
      compensationZh: r['代偿/质量要求(中)'] || null,
      compensationEn: r['代偿/质量要求(英)'] || null,
      aiEvaluable: aiEvalNorm(r['可AI评估']),
      aiTargetAngle: r['AI目标角度'] && r['AI目标角度'] !== '—' ? r['AI目标角度'] : null,
      aiAngleDirection: aiDirNorm(r['AI角度方向(repDirection)']),
      weeklyFrequency: WEEKLY_FREQUENCY[exId] ?? DEFAULT_WEEKLY_FREQUENCY,
    })
  }

  return {
    id: pm.id,
    variantGroup: pm.id,
    nameZh, nameEn,
    bodyPart: pm.bodyPart,
    rehabType: 'REHAB',
    totalWeeks: pm.totalWeeks,
    variantLabelZh: pm.variantLabelZh, variantLabelEn: pm.variantLabelEn,
    disclaimerZh: DISCLAIMER_ZH, disclaimerEn: DISCLAIMER_EN,
    sourceRef: pm.sourceRef,
    verified: true,
    isActive: true,
    contraindications: [{
      movementZh: pm.contraindication.movementZh, movementEn: pm.contraindication.movementEn,
      noteZh: pm.contraindication.noteZh, noteEn: pm.contraindication.noteEn,
      severity: 'high', sortOrder: 0,
    }],
    phases: phases.map(({ _norm, ...p }) => p),
  }
})

const catalog = {
  generatedFrom: [
    'content-review/动作总表_v3.csv', 'content-review/动作-部位映射.csv',
    'content-review/计划-动作明细-最终.csv', 'prisma/content/plan-meta.ts', 'prisma/content/exercise-meta.ts',
  ],
  exercises, plans,
}

writeFileSync(join(HERE, 'rehab-catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8')

const exCount = exercises.length
const planCount = plans.length
const teCount = plans.reduce((a, p) => a + p.phases.reduce((b, ph) => b + ph.exercises.length, 0), 0)
const phCount = plans.reduce((a, p) => a + p.phases.length, 0)
console.log(`✅ rehab-catalog.json written`)
console.log(`   exercises=${exCount}  plans=${planCount}  phases=${phCount}  templateExercises=${teCount}`)
if (missingMedia.length) console.warn(`⚠️  missing media (${missingMedia.length}):`, missingMedia.join(', '))
if (unmatchedPhase.length) console.warn(`⚠️  unmatched phases:`, [...new Set(unmatchedPhase)].join(' | '))
if (unknownExercise.length) console.warn(`⚠️  unknown exercise ids:`, [...new Set(unknownExercise)].join(' | '))
