/**
 * 法务页面（公开、无需登录）
 *
 *   GET /privacy  隐私政策
 *   GET /terms    服务条款
 *
 * 用途：App Store 提审需要一个公开可访问的隐私政策 URL；同时供 App 内
 * 「隐私政策 / 服务条款」链接外跳。自包含 HTML（内联样式，无依赖），
 * 英文在前（美区审核读英文），中文在后。术语全部中性（GymLog / 训练），
 * 不含医疗类措辞。
 */
import { Router } from 'express'

const router = Router()

const CONTACT_EMAIL = 'legal@gymlog.cn'
const UPDATED = '2026-05-17'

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
  .meta { color:#6b7280; font-size:14px; margin-bottom:8px; }
  .sep { border:0; border-top:1px solid #e5e7eb; margin:48px 0; }
  a { color:#2563eb; }
  footer { margin-top:48px; color:#6b7280; font-size:13px; }
</style>
</head>
<body>
<div class="wrap">
${body}
<footer>GymLog — Personal training log. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></footer>
</div>
</body>
</html>`
}

const PRIVACY = page('Privacy Policy', `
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
`)

const TERMS = page('Terms of Service', `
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
`)

const SUPPORT = page('Support', `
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
`)

function sendHtml(html: string) {
  return (_req: import('express').Request, res: import('express').Response) => {
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(html)
  }
}

router.get('/privacy', sendHtml(PRIVACY))
router.get('/terms', sendHtml(TERMS))
router.get('/support', sendHtml(SUPPORT))

export default router
