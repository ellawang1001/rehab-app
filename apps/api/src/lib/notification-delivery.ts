import { randomUUID } from 'node:crypto'
import type { NotificationType, PlanType } from '@prisma/client'
import { prisma } from './prisma.js'

// triggerReason carries an internal lease marker for these deterministic task IDs.
// Legacy rows use createdAt as their initial lease start. No schema change is needed.
const LEASE_MS = 10 * 60 * 1000
export async function deliverNotification(
  task: { id: string; userId: string; type: NotificationType; planId?: string; planType?: PlanType },
  send: () => Promise<void>,
  now = new Date(),
): Promise<void> {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return
  const existing = await prisma.notification.findUnique({ where: { id: task.id } })
  if (existing?.status === 'SENT') return
  if (existing?.status === 'PENDING') {
    let until = existing.createdAt.getTime() + LEASE_MS
    try {
      const marker = JSON.parse(existing.triggerReason || '{}')
      if (typeof marker.leaseUntil === 'number') until = marker.leaseUntil
    } catch { /* Legacy trigger descriptions have no lease marker. */ }
    if (until > now.getTime()) return
  }
  const marker = JSON.stringify({ leaseUntil: now.getTime() + LEASE_MS, token: randomUUID() })
  if (existing) {
    const claim = await prisma.notification.updateMany({
      where: { id: task.id, status: existing.status, triggerReason: existing.triggerReason },
      data: { status: 'PENDING', triggerReason: marker },
    })
    if (!claim.count) return
  } else {
    try {
      await prisma.notification.create({ data: { ...task, status: 'PENDING', triggerReason: marker } })
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') return
      throw error
    }
  }
  let delivered = false
  try {
    await send()
    delivered = true
    await prisma.notification.updateMany({
      where: { id: task.id, status: 'PENDING', triggerReason: marker },
      data: { status: 'SENT', sentAt: now },
    })
  } catch (error) {
    if (!delivered) {
      await prisma.notification.updateMany({
        where: { id: task.id, status: 'PENDING', triggerReason: marker },
        data: { status: 'FAILED' },
      })
    }
    // SMTP and our database cannot commit atomically. An expired uncertain delivery
    // is retried to prevent permanent loss; a crash after SMTP acceptance can duplicate it.
    throw error
  }
}
