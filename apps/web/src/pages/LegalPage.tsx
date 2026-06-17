import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '@/components/PageHeader'

/**
 * App 内法务页（隐私政策 / 服务条款），带统一返回头，从「我的 → 设置」进入。
 * 正文与后端 /privacy /terms 同源对齐（后端 URL 仍保留作 App Store 提审 + ICP/公安备案）。
 * 数据存储一段采用与部署无关的中性表述，避免国际版构建下出现"中国境内服务器"的不准确声明。
 */

const CONTACT = 'legal@gymlog.cn'
const UPDATED = '2026-05-17'

type Section = { h?: string; p: string }

const CONTENT: Record<'privacy' | 'terms', { titleZh: string; titleEn: string; zh: Section[]; en: Section[] }> = {
  privacy: {
    titleZh: '隐私政策',
    titleEn: 'Privacy Policy',
    zh: [
      { p: '训练记录是一款个人健身训练记录工具，帮助你记录训练计划、追踪训练进度、记录身体数据。本政策说明我们收集哪些信息以及如何使用。' },
      { h: '1. 我们收集的信息', p: '仅收集你在使用过程中主动填写的信息：姓名、邮箱、训练记录、训练数据，以及身体数据（如体重、体脂率等）。你不填写，我们就不会收集。' },
      { h: '2. 信息的使用', p: '用于生成和调整你的训练计划、追踪训练进度、发送你已开启的训练提醒，以及改进服务。我们不会将你的数据用于广告，也不会出售你的数据。' },
      { h: '3. 信息共享', p: '除法律法规要求外，我们不会向第三方披露你的个人信息，也不会与广告商共享。' },
      { h: '4. 数据存储与安全', p: '我们采取合理的安全措施保护你的信息。数据在你的账号有效期内保留；当你删除账号时，相关个人数据将一并删除。' },
      { h: '5. 你的权利', p: `你可以随时在应用内访问、更正或删除个人信息，也可以随时删除账号。如有需要，请联系 ${CONTACT}。` },
      { h: '6. 未成年人', p: '本应用不面向儿童，我们不会有意收集儿童的信息。' },
      { h: '7. 政策更新', p: '我们可能不时更新本政策，并在应用内公布更新后的版本。' },
      { h: '8. 联系我们', p: `关于本政策的疑问，请联系 ${CONTACT}。` },
    ],
    en: [
      { p: 'GymLog is a personal training log that helps you record training plans, track training progress, and log body measurements. This policy explains what we collect and how we use it.' },
      { h: '1. Information We Collect', p: 'Information you actively provide while using the app: your name, email address, training records, training data, and body measurements (such as weight and range-of-motion entries). We do not collect this data unless you enter it.' },
      { h: '2. How We Use Information', p: 'We use the information to generate and adjust your training plans, track your training progress, send training reminders you have enabled, and improve the service. We do not use your data for advertising and we do not sell it.' },
      { h: '3. Data Sharing', p: 'We do not disclose your personal information to third parties, except where required by law. We do not share your data with advertisers.' },
      { h: '4. Data Retention & Security', p: 'We apply reasonable security measures to protect your information. Your data is retained while your account is active; when you delete your account, the associated personal data is removed.' },
      { h: '5. Your Rights', p: `You may access, correct, or delete your personal information, and you may delete your account at any time from within the app. For requests, contact ${CONTACT}.` },
      { h: '6. Children', p: 'The app is not directed to children and we do not knowingly collect data from children.' },
      { h: '7. Changes', p: 'We may update this policy from time to time and will post the updated version in the app.' },
      { h: '8. Contact', p: `Questions about this policy: ${CONTACT}` },
    ],
  },
  terms: {
    titleZh: '服务条款',
    titleEn: 'Terms of Service',
    zh: [
      { h: '1. 服务内容', p: '训练记录是一款个人健身训练记录工具，提供训练计划记录、训练进度追踪、训练提醒等功能，帮助你管理日常训练。' },
      { h: '2. 用户责任', p: '请根据自身情况设定训练强度、安全训练。训练中如感到不适，请立即停止。' },
      { h: '3. 免责声明', p: '应用内提供的训练内容仅供参考。因使用本应用引起的任何意外或损失，我们不承担责任。' },
      { h: '4. 知识产权', p: '本应用的全部内容、设计与代码均受版权保护，未经授权不得复制或使用。' },
      { h: '5. 联系我们', p: CONTACT },
    ],
    en: [
      { h: '1. The Service', p: 'GymLog is a personal training log that provides training plan logging, training progress tracking, and training reminders to help you manage your daily training.' },
      { h: '2. User Responsibility', p: 'You should set your training intensity according to your own condition and train safely. If you feel unwell during training, stop immediately.' },
      { h: '3. Disclaimer', p: 'Training content provided in the app is for reference only. We are not responsible for any incident or loss arising from your use of the app.' },
      { h: '4. Intellectual Property', p: 'All content, design, and code are protected by copyright and may not be reproduced or used without authorization.' },
      { h: '5. Contact', p: CONTACT },
    ],
  },
}

export default function LegalPage() {
  const { doc } = useParams<{ doc: string }>()
  const { i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')

  const key: 'privacy' | 'terms' = doc === 'terms' ? 'terms' : 'privacy'
  const c = CONTENT[key]
  const sections = isZh ? c.zh : c.en
  const title = isZh ? c.titleZh : c.titleEn

  return (
    <div className="min-h-[80vh] px-4 pb-10 fade-in">
      <PageHeader back backTo="/profile" title={title} />

      <p className="mb-5 text-xs text-gray-400">
        {(isZh ? '应用：训练记录 · 最后更新：' : 'App: GymLog · Last updated: ') + UPDATED}
      </p>

      <div className="space-y-4">
        {sections.map((s, i) => (
          <div key={i}>
            {s.h && <h2 className="mb-1 text-[15px] font-bold text-[#34322E]">{s.h}</h2>}
            <p className="text-sm leading-relaxed text-gray-600">{s.p}</p>
          </div>
        ))}
      </div>

      <p className="mt-8 border-t border-gray-100 pt-4 text-xs leading-relaxed text-gray-400">
        {isZh ? `训练记录 — 个人健身训练记录工具。联系：${CONTACT}` : `GymLog — Personal training log. Contact: ${CONTACT}`}
      </p>
    </div>
  )
}
