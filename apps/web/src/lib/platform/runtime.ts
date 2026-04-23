/**
 * 运行时平台检测
 *
 * 应用可能跑在 3 种环境：
 * - Web（桌面/移动浏览器）：最常见
 * - iOS 原生（Capacitor + WKWebView）：App Store 上架版
 * - Android 原生（Capacitor + WebView）：应用商店上架版
 *
 * 99% 的代码不需要关心平台 —— Web API（localStorage、getUserMedia、fetch
 * 等）在 Capacitor 的 WebView 里都正常工作。
 *
 * 但以下场景可能需要条件分支：
 * - UI 适配（iOS 底部安全区、Android 返回键）
 * - 使用原生增强 API（Capacitor 插件）
 * - 去掉某些 Web 专属功能（如"下载为 PDF"在 native 走原生分享）
 *
 * 用法：
 *   import { isNative, isIOS, getPlatform } from '@/lib/platform/runtime'
 *   if (isIOS()) { ... }
 */

export type Platform = 'web' | 'ios' | 'android'

/**
 * 获取当前平台。
 *
 * 检测方式：
 * - 如果 window.Capacitor 存在（Capacitor 注入的全局对象）→ 根据 getPlatform() 返回 ios/android
 * - 否则默认 web
 *
 * 这种检测是运行时的，不需要安装 @capacitor/core 依赖。
 */
export function getPlatform(): Platform {
  if (typeof window === 'undefined') return 'web'
  const cap = (window as any).Capacitor
  if (!cap || typeof cap.getPlatform !== 'function') return 'web'
  const p = cap.getPlatform()
  if (p === 'ios') return 'ios'
  if (p === 'android') return 'android'
  return 'web'
}

/**
 * 是否在原生容器（iOS 或 Android）内运行。
 */
export function isNative(): boolean {
  const p = getPlatform()
  return p === 'ios' || p === 'android'
}

export function isIOS(): boolean {
  return getPlatform() === 'ios'
}

export function isAndroid(): boolean {
  return getPlatform() === 'android'
}

export function isWeb(): boolean {
  return getPlatform() === 'web'
}
