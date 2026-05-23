/**
 * 公开页面（公开、无需登录）
 *
 *   GET /            落地页（仅 gymlog.cn / www.gymlog.cn 主域返回；见 index.ts 按 Host 分发）
 *   GET /home        落地页（直达，便于测试）
 *   GET /privacy     隐私政策
 *   GET /terms       服务条款
 *   GET /support     支持页
 *
 * 用途：
 *   - App Store 提审需要公开可访问的隐私政策 URL
 *   - 中国大陆网站公安/ICP 备案要求：备案域名网站底部展示备案号并链到
 *     beian.miit.gov.cn（公安号链到 beian.mps.gov.cn）
 *
 * 备案号通过环境变量注入（仅国内部署设置），按请求实时渲染：
 *   - ICP_NUMBER              ICP 备案号（如 浙ICP备2026034782号-1）
 *   - PUBLIC_SECURITY_NUMBER  公安备案号（如 浙公网安备 33010xxxxxxxxxx 号）
 * 海外部署不设这些变量 → 底部不显示备案号。
 *
 * 法务页正文为英文（美区审核读英文）；落地页为中文（国内主域展示）。
 * 术语全部中性（GymLog / 训练 / 健身），不含医疗类措辞。
 */
import { Router } from 'express'

const router = Router()

const CONTACT_EMAIL = 'legal@gymlog.cn'
const UPDATED = '2026-05-17'

/** 备案号底栏（仅在设置了 ICP_NUMBER 的国内部署渲染）。按请求实时读环境变量。 */
function beianFooter(): string {
  const icp = process.env.ICP_NUMBER
  const psb = process.env.PUBLIC_SECURITY_NUMBER
  if (!icp) return ''
  const icpLink = `<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">${icp}</a>`
  const psbLink = psb
    ? ` &nbsp;·&nbsp; <a href="https://beian.mps.gov.cn/" target="_blank" rel="noopener">${psb}</a>`
    : ''
  return `<div class="beian">${icpLink}${psbLink}</div>`
}

function page(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · GymLog</title>
<style>
  :root { color-scheme: light; }
  body { margin:0; background:#f7f7f8; color:#1f2937;
    font:16px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif; }
  .wrap { max-width:720px; margin:0 auto; padding:40px 20px 80px; }
  h1 { font-size:24px; margin:0 0 4px; }
  h2 { font-size:18px; margin:32px 0 8px; }
  ul { padding-left:20px; }
  .meta { color:#6b7280; font-size:14px; margin-bottom:8px; }
  .sep { border:0; border-top:1px solid #e5e7eb; margin:48px 0; }
  a { color:#2563eb; }
  footer { margin-top:48px; color:#6b7280; font-size:13px; }
  .beian { margin-top:8px; }
  .beian a { color:#6b7280; }
</style>
</head>
<body>
<div class="wrap">
${body}
<footer>GymLog — Personal training log. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>${beianFooter()}</footer>
</div>
</body>
</html>`
}

const LANDING_BODY = `
<h1>GymLog 训练记录</h1>
<p>GymLog 是一款个人健身训练记录工具，帮助你记录每一次训练、跟随训练计划、长期追踪自己的进步。</p>

<h2>主要功能</h2>
<ul>
  <li>结构化训练计划，按周循序推进</li>
  <li>每日打卡，保持训练习惯</li>
  <li>进步追踪：完成率、连续打卡、每周趋势</li>
  <li>身体数据记录（体重、关节活动度）</li>
  <li>训练提醒，不错过每次训练</li>
</ul>

<h2>下载</h2>
<p>iOS 版已在 App Store 上线，中国区版本即将推出。</p>

<h2>相关链接</h2>
<p><a href="/privacy">隐私政策</a> &nbsp;·&nbsp; <a href="/terms">服务条款</a> &nbsp;·&nbsp; <a href="/support">支持</a></p>
`

const PRIVACY_BODY = `
<h1>Privacy Policy</h1>
<p class="meta">App: GymLog &nbsp;·&nbsp; Last updated: ${UPDATED}</p>
<p>GymLog is a personal training log that helps you record training plans, track training progress, and log body measurements. This policy explains what we collect and how we use it.</p>

<h2>1. Information We Collect</h2>
<p>Information you actively provide while using the app: your name, email address, training records, training data, and body measurements (such as weight and range-of-motion entries). We do not collect this data unless you enter it.</p>

<h2>2. How We Use Information</h2>
<p>We use the information to generate and adjust your training plans, track your training progress, send training reminders you have enabled, and improve the service. We do not use your data for advertising and we do not sell it.</p>

<h2>3. Data Sharing</h2>
<p>We do not disclose your personal information to third parties, except where required by law. We do not share your data with advertisers.</p>

<h2>4. Data Retention &amp; Security</h2>
<p>We apply reasonable security measures to protect your information. Your data is retained while your account is active; when you delete your account, the associated personal data is removed.</p>

<h2>5. Your Rights</h2>
<p>You may access, correct, or delete your personal information, and you may delete your account at any time from within the app. For requests, contact <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>

<h2>6. Children</h2>
<p>The app is not directed to children and we do not knowingly collect data from children.</p>

<h2>7. Changes</h2>
<p>We may update this policy from time to time and will post the updated version on this page.</p>

<h2>8. Contact</h2>
<p>Questions about this policy: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
`

const TERMS_BODY = `
<h1>Terms of Service</h1>
<p class="meta">App: GymLog &nbsp;·&nbsp; Last updated: ${UPDATED}</p>

<h2>1. The Service</h2>
<p>GymLog is a personal training log that provides training plan logging, training progress tracking, and training reminders to help you manage your daily training.</p>

<h2>2. User Responsibility</h2>
<p>You should set your training intensity according to your own condition and train safely. If you feel unwell during training, stop immediately.</p>

<h2>3. Disclaimer</h2>
<p>Training content provided in the app is for reference only. We are not responsible for any incident or loss arising from your use of the app.</p>

<h2>4. Intellectual Property</h2>
<p>All content, design, and code are protected by copyright and may not be reproduced or used without authorization.</p>

<h2>5. Contact</h2>
<p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
`

const SUPPORT_BODY = `
<h1>GymLog Support</h1>
<p class="meta">App: GymLog &nbsp;·&nbsp; Last updated: ${UPDATED}</p>
<p>Need help with GymLog? The most common questions are answered below. If you can't find what you need, email us and we'll reply within 2 business days.</p>

<h2>Getting Started</h2>
<p>After creating an account, complete the short onboarding (set a start date and choose a training plan) to unlock your training plan, daily check-ins, and progress tracking.</p>

<h2>Managing Reminders</h2>
<p>Open Dashboard &rarr; Settings to turn training reminders on or off and set your preferred reminder time.</p>

<h2>Deleting Your Account</h2>
<p>You can permanently delete your account and all associated data at any time: Dashboard &rarr; Settings &rarr; Danger Zone &rarr; Delete Account, then confirm with your password.</p>

<h2>Contact Us</h2>
<p>For any other question or issue, email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
`

/** 落地页 HTML（按请求渲染，含实时备案号）。供 index.ts 按 Host 分发到主域根路径。 */
export function renderLandingPage(): string {
  return page('GymLog 训练记录', LANDING_BODY)
}

function sendHtml(build: () => string) {
  return (_req: import('express').Request, res: import('express').Response) => {
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(build())
  }
}

router.get('/home', sendHtml(renderLandingPage))
router.get('/privacy', sendHtml(() => page('Privacy Policy', PRIVACY_BODY)))
router.get('/terms', sendHtml(() => page('Terms of Service', TERMS_BODY)))
router.get('/support', sendHtml(() => page('Support', SUPPORT_BODY)))

export default router
