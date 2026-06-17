// 判断数据库是否「已初始化」，供 start.sh 决定是否全新重建。
// 用 Prisma（与 app 同一套连接，最可靠），输出之一：
//   YES      已初始化（存在 admin@gymlog.cn）→ 不要重建
//   NO       连得上、但没有该账号 → 需要初始化
//   NO_TABLE 连得上、但 User 表不存在（全新空库）→ 需要初始化
//   ERR      连不上 / 查不了 → 绝不重建（fail-safe，避免误清生产库）
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // 1) 先确认能连数据库
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    console.log('ERR')
    return
  }
  // 2) 查 admin 账号；User 表不存在 → 全新库
  try {
    const u = await prisma.user.findFirst({ where: { email: 'admin@gymlog.cn' }, select: { id: true } })
    console.log(u ? 'YES' : 'NO')
  } catch {
    console.log('NO_TABLE')
  }
}

main()
  .catch(() => console.log('ERR'))
  .finally(() => prisma.$disconnect())
