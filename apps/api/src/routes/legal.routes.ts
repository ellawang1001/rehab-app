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

function page(title: string, body: string, lang: 'en' | 'zh' = 'en'): string {
  const zh = lang === 'zh'
  const htmlLang = zh ? 'zh-CN' : 'en'
  const brand = zh ? '训练记录' : 'GymLog'
  const foot = zh
    ? `训练记录 — 个人健身训练记录工具。联系：<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`
    : `GymLog — Personal training log. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`
  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · ${brand}</title>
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
<footer>${foot}${beianFooter()}</footer>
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

const PRIVACY_BODY_ZH = `
<h1>隐私政策</h1>
<p class="meta">应用：训练记录 &nbsp;·&nbsp; 最后更新：${UPDATED}</p>
<p>训练记录是一款个人健身训练记录工具，帮助你记录训练计划、追踪训练进度、记录身体数据。本政策说明我们收集哪些信息以及如何使用。</p>

<h2>1. 我们收集的信息</h2>
<p>仅收集你在使用过程中主动填写的信息：姓名、邮箱、训练记录、训练数据，以及身体数据（如体重、体脂率等）。你不填写，我们就不会收集。</p>

<h2>2. 信息的使用</h2>
<p>用于生成和调整你的训练计划、追踪训练进度、发送你已开启的训练提醒，以及改进服务。我们不会将你的数据用于广告，也不会出售你的数据。</p>

<h2>3. 信息共享</h2>
<p>除法律法规要求外，我们不会向第三方披露你的个人信息，也不会与广告商共享。</p>

<h2>4. 数据存储与安全</h2>
<p>你的数据存储于中国境内的服务器，我们采取合理的安全措施加以保护。数据在你的账号有效期内保留；当你删除账号时，相关个人数据将一并删除。</p>

<h2>5. 你的权利</h2>
<p>你可以随时在应用内访问、更正或删除个人信息，也可以随时删除账号。如有需要，请联系 <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>。</p>

<h2>6. 未成年人</h2>
<p>本应用不面向儿童，我们不会有意收集儿童的信息。</p>

<h2>7. 政策更新</h2>
<p>我们可能不时更新本政策，并在本页面公布更新后的版本。</p>

<h2>8. 联系我们</h2>
<p>关于本政策的疑问，请联系 <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>。</p>
`

const TERMS_BODY_ZH = `
<h1>服务条款</h1>
<p class="meta">应用：训练记录 &nbsp;·&nbsp; 最后更新：${UPDATED}</p>

<h2>1. 服务内容</h2>
<p>训练记录是一款个人健身训练记录工具，提供训练计划记录、训练进度追踪、训练提醒等功能，帮助你管理日常训练。</p>

<h2>2. 用户责任</h2>
<p>请根据自身情况设定训练强度、安全训练。训练中如感到不适，请立即停止。</p>

<h2>3. 免责声明</h2>
<p>应用内提供的训练内容仅供参考。因使用本应用引起的任何意外或损失，我们不承担责任。</p>

<h2>4. 知识产权</h2>
<p>本应用的全部内容、设计与代码均受版权保护，未经授权不得复制或使用。</p>

<h2>5. 联系我们</h2>
<p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
`

const SUPPORT_BODY_ZH = `
<h1>训练记录 · 支持</h1>
<p class="meta">应用：训练记录 &nbsp;·&nbsp; 最后更新：${UPDATED}</p>
<p>需要帮助？下面是常见问题。如果没有找到答案，发邮件给我们，我们会在 2 个工作日内回复。</p>

<h2>开始使用</h2>
<p>注册账号后，完成简短的引导（设置开始日期、选择训练计划），即可解锁训练计划、每日打卡和进度追踪。</p>

<h2>管理提醒</h2>
<p>打开「仪表板 → 设置」，可开启或关闭训练提醒，并设置提醒时间。</p>

<h2>删除账号</h2>
<p>你可以随时永久删除账号及全部相关数据：仪表板 → 设置 → 危险区域 → 删除账号，输入密码确认。</p>

<h2>联系我们</h2>
<p>其它问题或反馈，请发邮件至 <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>。</p>
`

/** 落地页 HTML（按请求渲染，含实时备案号）。供 index.ts 按 Host 分发到主域根路径。 */
export function renderLandingPage(): string {
  return page('训练记录', LANDING_BODY, 'zh')
}

function sendHtml(build: () => string) {
  return (_req: import('express').Request, res: import('express').Response) => {
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(build())
  }
}

/** 按域名出语言：*.gymlog.cn（国内部署）→ 中文，其它（海外/Railway）→ 英文。 */
function sendHtmlByHost(buildEn: () => string, buildZh: () => string) {
  return (req: import('express').Request, res: import('express').Response) => {
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    const host = (req.hostname || req.headers.host || '').toLowerCase()
    res.send(host.includes('gymlog.cn') ? buildZh() : buildEn())
  }
}

router.get('/home', sendHtml(renderLandingPage))
router.get('/privacy', sendHtmlByHost(
  () => page('Privacy Policy', PRIVACY_BODY, 'en'),
  () => page('隐私政策', PRIVACY_BODY_ZH, 'zh'),
))
router.get('/terms', sendHtmlByHost(
  () => page('Terms of Service', TERMS_BODY, 'en'),
  () => page('服务条款', TERMS_BODY_ZH, 'zh'),
))
router.get('/support', sendHtmlByHost(
  () => page('Support', SUPPORT_BODY, 'en'),
  () => page('支持', SUPPORT_BODY_ZH, 'zh'),
))

export default router
