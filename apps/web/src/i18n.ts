import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// 英文翻译
import translationEN from './locales/en/common.json'
import translationZH from './locales/zh/common.json'

const resources = {
  en: { translation: translationEN },
  zh: { translation: translationZH }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',  // 默认英文
    debug: false,
    interpolation: {
      escapeValue: false // React 已经处理了 XSS 防护
    },
    detection: {
      order: ['localStorage'],  // 只检测 localStorage，不使用浏览器语言
      caches: ['localStorage']
    }
  })

export default i18n
