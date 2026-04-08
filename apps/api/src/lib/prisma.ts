import { PrismaClient } from '@prisma/client'

/**
 * Prisma 单例实例
 * 避免在开发模式下因热重载创建多个实例
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  heartbeatInterval: NodeJS.Timeout | undefined
}

// Prisma 连接池配置
const prismaConfig = {
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  // 生产环境减少日志，开发环境保留详细日志便于调试
  log: process.env.NODE_ENV === 'production'
    ? ['error']
    : ['query', 'info', 'warn', 'error'],
}

export const prisma = globalForPrisma.prisma || new PrismaClient(prismaConfig)

// 生产环境启用心跳机制（保持数据库连接活跃，防止空闲超时断开）
// 每 5 分钟执行一次简单查询，占用资源可忽略不计
if (process.env.NODE_ENV === 'production' && !globalForPrisma.heartbeatInterval) {
  globalForPrisma.heartbeatInterval = setInterval(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`
      console.log('[Prisma] Heartbeat OK at', new Date().toISOString())
    } catch (error) {
      console.error('[Prisma] Heartbeat failed:', error)
    }
  }, 5 * 60 * 1000) // 5 分钟
}

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export default prisma
