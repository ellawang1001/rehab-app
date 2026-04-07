// 插入管理员账号到数据库
// 用法：npx tsx scripts/seed-admin.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = 'admin@localhost'
  const password = 'wangok1'
  const passwordHash = await bcrypt.hash(password, 10)

  // 使用 upsert 确保管理员账号存在
  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      updatedAt: new Date(),
    },
    create: {
      email,
      passwordHash,
      name: 'Admin',
      role: 'ADMIN',
      languagePreference: 'ZH',
    },
  })

  console.log('✅ 管理员账号已创建/更新:')
  console.log('   Email:', email)
  console.log('   密码:', password)
  console.log('   ID:', admin.id)
  console.log('   Role:', admin.role)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
