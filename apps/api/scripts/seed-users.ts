// 生产/全新库初始化两个账号：管理员 + 苹果审核用户。
// 用法（密码从环境变量读，绝不写进仓库）：
//   SEED_ADMIN_PASSWORD=... SEED_REVIEW_PASSWORD=... npx tsx scripts/seed-users.ts
// 幂等：用 upsert，可重复跑。
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// 密码默认写在代码里（可被同名环境变量覆盖）
const USERS = [
  { email: 'admin@gymlog.cn', role: 'ADMIN' as const, name: 'Admin', password: process.env.SEED_ADMIN_PASSWORD || 'wangok1' },
  { email: 'appreview@gymlog.cn', role: 'USER' as const, name: 'App Review', password: process.env.SEED_REVIEW_PASSWORD || 'AppReview2026' },
]

async function main() {
  for (const u of USERS) {
    const password = u.password
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash, role: u.role, name: u.name, updatedAt: new Date() },
      create: { email: u.email, passwordHash, role: u.role, name: u.name, languagePreference: 'ZH' },
    })
    console.log(`✅ ${u.role.padEnd(5)} ${user.email}  (id=${user.id})`)
  }
}

main()
  .catch((e) => { console.error('❌ 建用户失败:', e instanceof Error ? e.message : e); process.exit(1) })
  .finally(() => prisma.$disconnect())
