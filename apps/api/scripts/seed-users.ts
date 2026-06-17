// 生产/全新库初始化两个账号：管理员 + 苹果审核用户。
// 用法（密码从环境变量读，绝不写进仓库）：
//   SEED_ADMIN_PASSWORD=... SEED_REVIEW_PASSWORD=... npx tsx scripts/seed-users.ts
// 幂等：用 upsert，可重复跑。
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const USERS = [
  { email: 'admin@gymlog.cn', role: 'ADMIN' as const, name: 'Admin', passwordEnv: 'SEED_ADMIN_PASSWORD' },
  { email: 'appreview@gymlog.cn', role: 'USER' as const, name: 'App Review', passwordEnv: 'SEED_REVIEW_PASSWORD' },
]

async function main() {
  for (const u of USERS) {
    const password = process.env[u.passwordEnv]
    if (!password) {
      throw new Error(`缺少环境变量 ${u.passwordEnv}（${u.email} 的密码）`)
    }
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
