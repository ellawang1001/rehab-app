import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { ENGLISH_ONLY } from './lib/language-policy'

// 英文翻译
import translationEN from './locales/en/common.json'
import translationZH from './locales/zh/common.json'

const resources = {
  en: { translation: translationEN },
  zh: { translation: translationZH }
}

if (!ENGLISH_ONLY) i18n.use(LanguageDetector)

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: ENGLISH_ONLY ? 'en' : undefined,
    fallbackLng: 'en',  // 默认英文
    // 把设备语言的地区码归一化：zh-CN→zh、en-US→en
    // 否则 navigator 检测到 'zh-CN' 会让代码里大量 `i18n.language === 'zh'` 判断失效，导致中英混杂
    load: 'languageOnly',
    supportedLngs: ENGLISH_ONLY ? ['en'] : ['en', 'zh'],
    debug: false,
    interpolation: {
      escapeValue: false // React 已经处理了 XSS 防护
    },
    detection: {
      // 先看用户手动选过的（localStorage），没有则读设备/浏览器语言（navigator）
      // Capacitor App 内 navigator.language = iPhone 系统语言，故 App 也能自动判断
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  })

export default i18n
