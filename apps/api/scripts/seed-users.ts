// 生产/全新库初始化两个账号：管理员 + 苹果审核用户。
// 用法（密码从环境变量读，绝不写进仓库）：
//   SEED_ADMIN_PASSWORD=... SEED_REVIEW_PASSWORD=... npx tsx scripts/seed-users.ts
// 幂等：用 upsert，可重复跑。
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// 密码默认写在代码里（可被同名环境变量覆盖）。
// 语言：苹果审核账号海外默认英文（SEED_REVIEW_LANG 可覆盖，中国部署设为 ZH）；管理员中文。
const REVIEW_LANG = (process.env.SEED_REVIEW_LANG || 'EN').toUpperCase() === 'ZH' ? 'ZH' : 'EN'
const REVIEW_PASSWORD = process.env.SEED_REVIEW_PASSWORD || 'AppReview2026'
const USERS: { email: string; role: 'ADMIN' | 'USER'; name: string; password: string; lang: 'EN' | 'ZH' }[] = [
  { email: 'admin@gymlog.cn', role: 'ADMIN', name: 'Admin', password: process.env.SEED_ADMIN_PASSWORD || 'wangok1', lang: 'ZH' },
  { email: 'appreview@gymlog.cn', role: 'USER', name: 'App Review', password: REVIEW_PASSWORD, lang: REVIEW_LANG },
]

// 中国区还要保留旧的 App Store 审核账号 appreviewcn@gymlog.cn（中国版 ASC 的
// Sign-In Required 一直填的是它；重灌后若缺它，审核员登不进会被拒）。仅国内部署建。
if (REVIEW_LANG === 'ZH') {
  USERS.push({ email: 'appreviewcn@gymlog.cn', role: 'USER', name: 'App Review CN', password: REVIEW_PASSWORD, lang: 'ZH' })
}

async function main() {
  for (const u of USERS) {
    const password = u.password
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash, role: u.role, name: u.name, languagePreference: u.lang, updatedAt: new Date() },
      create: { email: u.email, passwordHash, role: u.role, name: u.name, languagePreference: u.lang },
    })
    console.log(`✅ ${u.role.padEnd(5)} ${user.email}  (lang=${u.lang}, id=${user.id})`)
  }
}

main()
  .catch((e) => { console.error('❌ 建用户失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
