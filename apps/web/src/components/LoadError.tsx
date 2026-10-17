import { useTranslation } from 'react-i18next'
export function LoadError({ onRetry }: { onRetry: () => unknown }) {
  const { i18n } = useTranslation()
  const zh = i18n.language.startsWith('zh')
  return <div role="alert" className="rounded-xl bg-white p-6 text-center">
    <p>{zh ? '\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002' : 'Unable to load data. Please try again.'}</p>
    <button className="mt-3 font-semibold text-blue-600" onClick={() => { void onRetry() }}>{zh ? '\u91cd\u8bd5' : 'Retry'}</button>
  </div>
}
