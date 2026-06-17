// 把 prisma/migrations 下所有 migration 标记为「已应用」(baseline)。
// 背景：本项目 schema 已漂移，迁移历史不能从头干净构建（见 migrate diff）；
//   schema 由 `db push --force-reset` 精确管理。中国区 API 容器启动会跑
//   `prisma migrate deploy`，若 _prisma_migrations 为空会从 init 重放 → 撞已存在的表。
//   baseline 后 migrate deploy 变 no-op，容器正常启动。
// 幂等：已记录的 migration 跳过。
import { readdirSync, statSync } from 'fs'
import { execSync } from 'child_process'

const dir = 'prisma/migrations'
const migrations = readdirSync(dir)
  .filter((f) => { try { return statSync(`${dir}/${f}`).isDirectory() } catch { return false } })
  .sort()

let done = 0
let skipped = 0
for (const m of migrations) {
  try {
    execSync(`npx prisma migrate resolve --applied ${m}`, { stdio: 'pipe' })
    console.log(`  ✓ ${m}`)
    done++
  } catch {
    // 已记录 / 已应用 → 跳过
    console.log(`  - ${m}（已记录，跳过）`)
    skipped++
  }
}
console.log(`baseline 完成：标记 ${done} 个，跳过 ${skipped} 个`)
