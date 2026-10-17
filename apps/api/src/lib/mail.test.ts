import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn().mockResolvedValue({}) }))
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail }) } }))
import { sendCheckinReminder, sendMissedCheckinReminder, sendWeeklySummary, sendPlanCompletionEmail, sendPasswordResetCode } from './mail'

beforeEach(() => {
  sendMail.mockClear()
  vi.stubEnv('MAIL_USER', 'test@example.com')
  vi.stubEnv('MAIL_PASS', 'test-only')
})
afterEach(() => vi.unstubAllEnvs())

function expectEnglishMail() {
  const mail = sendMail.mock.calls[0][0]
  expect(mail.from).toContain('"GymLog"')
  expect(mail.to).toBe('user@example.com')
  expect(mail.subject + mail.text + mail.html).not.toMatch(/[\u3400-\u9fff]/)
  return mail
}

describe('English training emails', () => {
  it('sends an English reminder and escapes dynamic HTML', async () => {
    await sendCheckinReminder('user@example.com', '<User>', ['Knee & ankle'], 'EN')
    const mail = expectEnglishMail()
    expect(mail.text).toContain('Knee & ankle')
    expect(mail.html).toContain('&lt;User&gt;')
    expect(mail.html).toContain('Knee &amp; ankle')
  })
  it('sends a weekly summary with unchanged counts', async () => {
    await sendWeeklySummary('user@example.com', 'Sam', new Date('2026-10-12T00:00:00Z'), 3, 4, [{ planName: 'Shoulder', completed: 3, expected: 4 }], 'EN')
    const mail = expectEnglishMail()
    expect(mail.text).toContain('3/4 (75%)')
    expect(mail.text).toContain('Shoulder: 3/4')
  })
  it('sends an English completion email', async () => {
    await sendPlanCompletionEmail('user@example.com', 'Sam', 'Knee', 'REHAB', 'EN')
    expect(expectEnglishMail().subject).toContain('Congratulations')
  })
  it('uses the English brand for password reset', async () => {
    await sendPasswordResetCode('user@example.com', 'Sam', '123456', 'EN')
    expect(expectEnglishMail().text).toContain('123456')
  })
  it('preserves Chinese reminders when no language is supplied', async () => {
    await sendCheckinReminder('user@example.com', '用户', ['膝部训练'])
    expect(sendMail.mock.calls[0][0].subject).toContain('今日训练提醒')
    expect(sendMail.mock.calls[0][0].from).toContain('训练记录')
  })
})

it('sends English missed-checkin details with escaped dynamic content', async () => {
  await sendMissedCheckinReminder('user@example.com', '<Sam>', '2026-10-16', ['Knee & ankle'], 'EN')
  const mail = expectEnglishMail()
  expect(mail.text).toContain('2026-10-16')
  expect(mail.html).toContain('&lt;Sam&gt;')
})
