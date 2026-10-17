import nodemailer from 'nodemailer'

interface MailOptions {
  to: string
  subject: string
  html: string
  text?: string
  language?: 'ZH' | 'EN'
}

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.163.com',
  port: parseInt(process.env.MAIL_PORT || '465'),
  secure: process.env.MAIL_SECURE === 'true',
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 120000,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
})

/**
 * 发送邮件
 */
export async function sendEmail(options: MailOptions): Promise<void> {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.warn('邮件服务未配置，跳过发送')
    return
  }

  try {
    await transporter.sendMail({
      from: `"${options.language === 'EN' ? 'GymLog' : '训练记录'}" <${process.env.MAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    })
    console.log(`邮件已发送：${options.to}`)
  } catch (error) {
    console.error('邮件发送失败:', {
      to: options.to,
      subject: options.subject,
      error: error instanceof Error ? error.message : error,
    })
    throw error
  }
}

/**
 * 发送密码重置验证码邮件
 */
export async function sendPasswordResetCode(
  email: string,
  userName: string,
  code: string,
  language: 'ZH' | 'EN' = 'ZH'
): Promise<void> {
  const isZh = language !== 'EN'
  await sendEmail({
    to: email,
    language,
    subject: isZh ? '密码重置验证码' : 'Password reset code',
    text: isZh
      ? `${userName}，您好！\n\n您的密码重置验证码是：${code}\n\n验证码 15 分钟内有效。如非本人操作，请忽略此邮件。`
      : `Hi ${userName},\n\nYour password reset code is: ${code}\n\nThe code is valid for 15 minutes. If you didn't request this, please ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6b5ce7; margin-bottom: 20px;">🔑 ${isZh ? '密码重置' : 'Password reset'}</h2>
        <p style="font-size: 16px;">${isZh ? `${userName}，您好！` : `Hi ${userName},`}</p>
        <p style="font-size: 16px; color: #555;">${isZh ? '您的密码重置验证码：' : 'Your password reset code:'}</p>
        <div style="text-align: center; margin: 25px 0; padding: 20px; background: #f4f2ed; border-radius: 12px;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #34322E;">${code}</span>
        </div>
        <p style="font-size: 14px; color: #888;">${isZh ? '验证码 15 分钟内有效。如非本人操作，请忽略此邮件。' : 'Valid for 15 minutes. If you didn\'t request this, please ignore this email.'}</p>
        <p style="color: #999; font-size: 14px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">${isZh ? '此邮件由训练记录自动发送' : 'Sent automatically by GymLog'}</p>
      </div>
    `,
  })
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!))
}

async function sendEnglishTrainingEmail(email: string, subject: string, text: string): Promise<void> {
  await sendEmail({
    to: email,
    language: 'EN',
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;line-height:1.6"><h2>${escapeHtml(subject)}</h2><div style="white-space:pre-wrap">${escapeHtml(text)}</div><p>Sent automatically by GymLog</p></div>`,
  })
}

/**
 * 发送打卡提醒邮件
 */
export async function sendCheckinReminder(
  email: string,
  userName: string,
  planNames: string[],
  language: 'ZH' | 'EN' = 'ZH'
): Promise<void> {
  if (language === 'EN') {
    const plans = planNames.join(', ')
    return sendEnglishTrainingEmail(email, `Today's training reminder: ${plans}`,
      `Hi ${userName},\n\nIt is time for today's training.\nPlans: ${plans}\n\nOpen GymLog to complete your check-in.`)
  }
  const planList = planNames.length === 1
    ? planNames[0]
    : planNames.join('、')

  await sendEmail({
    to: email,
    subject: `今日训练提醒：${planList}`,
    text: `${userName}，您好！\n\n该进行今天的训练了！\n计划：${planList}\n\n请打开训练记录完成今日打卡。`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6b5ce7; margin-bottom: 20px;">🏋️ 今日训练提醒</h2>
        <p style="font-size: 16px;">${userName}，您好！</p>
        <p style="font-size: 16px; color: #555;">该进行今天的训练了！</p>
        <div style="background: linear-gradient(135deg, #6b5ce7 0%, #a56eea 100%); padding: 20px; border-radius: 12px; margin: 25px 0; color: white;">
          <p style="margin: 0 0 10px 0; font-size: 14px; opacity: 0.9;">今日训练计划：</p>
          <p style="margin: 0; font-size: 18px; font-weight: bold;">${planList}</p>
        </div>
        <p style="font-size: 16px; color: #555;">请打开训练记录完成今日打卡。</p>
        <p style="color: #999; font-size: 14px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">此邮件由训练记录自动发送</p>
      </div>
    `,
  })
}

/**
 * 发送每周总结邮件
 */
export async function sendWeeklySummary(
  email: string,
  userName: string,
  weekStart: Date,
  completedCount: number,
  totalCount: number,
  planSummaries: { planName: string; completed: number; expected: number }[],
  language: 'ZH' | 'EN' = 'ZH'
): Promise<void> {
  if (language === 'EN') {
    const percentage = totalCount > 0 ? Math.round(completedCount / totalCount * 100) : 0
    const week = `${weekStart.getUTCFullYear()}-${String(weekStart.getUTCMonth() + 1).padStart(2, '0')}-${String(weekStart.getUTCDate()).padStart(2, '0')}`
    const details = planSummaries.map(plan => `${plan.planName}: ${plan.completed}/${plan.expected}`).join('\n')
    return sendEnglishTrainingEmail(email, `Weekly training summary: ${week}`,
      `Hi ${userName},\n\nWeek starting ${week}\nCompleted: ${completedCount}/${totalCount} (${percentage}%)\n\n${details}\n\nKeep up your training!`)
  }
  const percentage = Math.round((completedCount / totalCount) * 100) || 0
  const weekEnd = new Date(weekStart)
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6)
  const weekStr = `${weekStart.getUTCMonth() + 1}/${weekStart.getUTCDate()}-${weekEnd.getUTCMonth() + 1}/${weekEnd.getUTCDate()}`

  await sendEmail({
    to: email,
    subject: `第 ${weekStr} 周训练总结`,
    text: `${userName}，您好！\n\n第 ${weekStr} 周训练总结\n\n完成：${completedCount}/${totalCount} (${percentage}%)\n\n继续保持！`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6b5ce7; margin-bottom: 20px;">📊 每周训练总结</h2>
        <p style="font-size: 16px;">${userName}，您好！</p>
        <p style="font-size: 14px; color: #888;">第 ${weekStr} 周 (${weekStart.getUTCMonth() + 1}/${weekStart.getUTCDate()} - ${weekEnd.getUTCMonth() + 1}/${weekEnd.getUTCDate()})</p>

        <div style="text-align: center; margin: 30px 0; padding: 30px; background: linear-gradient(135deg, #6b5ce7 0%, #a56eea 100%); border-radius: 16px; color: white;">
          <div style="font-size: 64px; font-weight: bold; line-height: 1;">
            ${percentage}%
          </div>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">
            完成率：${completedCount}/${totalCount}
          </p>
          ${percentage >= 80 ? '<p style="margin: 15px 0 0 0; font-size: 14px;">👍 太棒了，继续保持！</p>' : ''}
          ${percentage >= 50 && percentage < 80 ? '<p style="margin: 15px 0 0 0; font-size: 14px;">💪 不错的进展，加油！</p>' : ''}
          ${percentage < 50 ? '<p style="margin: 15px 0 0 0; font-size: 14px;">🔥 下周继续努力！</p>' : ''}
        </div>

        ${planSummaries.length > 0 ? `
          <div style="margin-top: 25px;">
            <h3 style="color: #333; font-size: 16px; border-bottom: 2px solid #6b5ce7; padding-bottom: 10px;">各计划完成情况</h3>
            ${planSummaries.map(plan => `
              <div style="padding: 15px; margin: 10px 0; background: #f8f9fa; border-radius: 8px; border-left: 4px solid ${plan.completed >= plan.expected ? '#22c55e' : plan.completed > 0 ? '#f59e0b' : '#ef4444'};">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-weight: bold; color: #333;">${plan.planName}</span>
                  <span style="color: #666;">${plan.completed}/${plan.expected}</span>
                </div>
                <div style="margin-top: 8px; background: #e9ecef; border-radius: 4px; height: 8px; overflow: hidden;">
                  <div style="width: ${plan.expected > 0 ? (plan.completed / plan.expected * 100) : 0}%; background: ${plan.completed >= plan.expected ? '#22c55e' : plan.completed > 0 ? '#f59e0b' : '#ef4444'}; height: 100%;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <p style="color: #999; font-size: 14px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">此邮件由训练记录自动发送</p>
      </div>
    `,
  })
}

/**
 * 发送计划完成通知邮件
 */
export async function sendPlanCompletionEmail(
  email: string,
  userName: string,
  planName: string,
  planType: 'REHAB' | 'FITNESS',
  language: 'ZH' | 'EN' = 'ZH'
): Promise<void> {
  if (language === 'EN') {
    return sendEnglishTrainingEmail(email, `Congratulations on completing ${planName}!`,
      `Hi ${userName},\n\nYou have completed your training plan: ${planName}.\n\nThank you for your dedication. You can review your training history or start a new plan in GymLog.`)
  }
  const icon = planType === 'REHAB' ? '🤸' : '💪'
  const title = planType === 'REHAB' ? '恢复计划' : '锻炼计划'

  await sendEmail({
    to: email,
    subject: `恭喜完成${planName}！`,
    text: `${userName}，恭喜！\n\n您已完成${title}：${planName}\n\n感谢您的坚持和努力！`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="text-align: center; padding: 30px; background: linear-gradient(135deg, #22c55e 0%, #4ade80 100%); border-radius: 16px; margin-bottom: 25px;">
          <div style="font-size: 48px; margin-bottom: 10px;">${icon}🎉</div>
          <h1 style="color: white; margin: 0; font-size: 24px;">恭喜完成！</h1>
        </div>

        <p style="font-size: 16px;">${userName}，您好！</p>
        <p style="font-size: 16px; color: #555;">
          您已经完成了${title}：
        </p>
        <div style="background: linear-gradient(135deg, #6b5ce7 0%, #a56eea 100%); padding: 20px; border-radius: 12px; margin: 20px 0; color: white; text-align: center;">
          <p style="margin: 0; font-size: 20px; font-weight: bold;">${planName}</p>
        </div>
        <p style="font-size: 16px; color: #555;">感谢您的坚持和努力，祝您越来越健康！</p>

        <div style="margin-top: 25px; padding: 20px; background: #f8f9fa; border-radius: 8px;">
          <p style="margin: 0 0 10px 0; font-size: 14px; color: #666;">💡 接下来您可以：</p>
          <ul style="margin: 0; padding-left: 20px; color: #555;">
            <li>开始新的训练计划</li>
            <li>查看历史训练记录</li>
            <li>调整您的训练目标</li>
          </ul>
        </div>

        <p style="color: #999; font-size: 14px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">此邮件由训练记录自动发送</p>
      </div>
    `,
  })
}

/** A missed check-in is evaluated after its calendar day has ended. */
export async function sendMissedCheckinReminder(
  email: string, userName: string, date: string, planNames: string[], language: 'ZH' | 'EN' = 'ZH',
): Promise<void> {
  const plans = planNames.join(', ')
  if (language === 'EN') {
    return sendEnglishTrainingEmail(email, `Missed check-in: ${date}`,
      `Hi ${userName},\n\nThere is no completed check-in for ${date}.\nPlans: ${plans}\n\nOpen GymLog to review your training records.`)
  }
  const text = `${userName}，您好！\n\n${date} 尚无已完成的打卡记录。\n计划：${plans}\n\n请打开 GymLog 查看训练记录。`
  await sendEmail({ to: email, language, subject: `未打卡提醒：${date}`, text,
    html: `<div style="white-space:pre-wrap">${escapeHtml(text)}</div>` })
}
