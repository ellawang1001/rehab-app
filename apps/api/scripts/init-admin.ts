// 管理员初始化脚本
// 运行：npm run init-admin

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function initAdmin() {
  try {
    const email = 'admin@localhost'
    const rawPassword = 'wangok1'

    // 检查管理员是否已存在
    const existingAdmin = await prisma.user.findFirst({
      where: { email }
    })

    if (existingAdmin) {
      console.log('⚠️  管理员账户已存在，跳过创建')
      console.log(`   用户名：${existingAdmin.email}`)
      console.log(`   角色：${existingAdmin.role}`)
      console.log('\n💡 如需重置密码，请先删除该用户后重新运行')
      return
    }

    // 密码加密
    const passwordHash = await bcrypt.hash(rawPassword, 10)

    // 创建管理员账户
    const admin = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: '管理员',
        role: 'ADMIN',
      }
    })

    console.log('✅ 管理员账户创建成功！')
    console.log(`   用户名：${admin.email}`)
    console.log(`   密码：${rawPassword}`)
    console.log(`   角色：${admin.role}`)
    console.log(`   ID: ${admin.id}`)

  } catch (error) {
    console.error('❌ 创建管理员失败:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

initAdmin()
