import { useTranslation } from 'react-i18next'
import { ENGLISH_ONLY } from '@/lib/language-policy'

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  if (ENGLISH_ONLY) return null

  return (
    <select
      value={i18n.language}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      className="rounded-md border border-input bg-white/80 px-3 py-2 text-sm backdrop-blur"
    >
      <option value="en">English</option>
      <option value="zh">中文</option>
    </select>
  )
}
