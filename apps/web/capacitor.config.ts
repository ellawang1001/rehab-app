import type { CapacitorConfig } from '@capacitor/cli'

/**
 * GymLog 原生 App 配置
 *
 * 运行时 App 内嵌 dist/ 里的前端构建产物，通过 fetch 调用 VITE_API_URL 指定的后端。
 *
 * Build 流程：
 *   npm run build                                # 先构建前端到 dist/
 *   npx cap sync ios                             # 同步到 iOS 原生项目
 *   cd ios/App && pod install                    # Mac 上做
 *   open App.xcworkspace                         # 用 Xcode 打开 → Archive
 */
const config: CapacitorConfig = {
  // 海外版 Bundle ID（个人 Apple 账号，除中国外地区，连 Railway）
  // 中国区版以后另注册 cn.gymlog.cn（同一个人账号，单独 App，连 api.gymlog.cn）
  appId: 'cn.gymlog.app',
  appName: 'GymLog',
  webDir: 'dist',

  // 服务端连接策略：不设置 server.url → App 内置前端静态资源 → 走 VITE_API_URL
  // 如果未来做 "Live Reload" 开发调试，设置 server.url = 'http://<本机IP>:3001'
  // 但生产必须不设置，否则 App Store 审核会因为"远程加载内容"被拒
  server: {
    // 强制 HTTPS 协议（防止任何 cleartext HTTP 请求被 ATS 拦截）
    androidScheme: 'https',
    cleartext: false,
  },

  ios: {
    // never：不让系统自动调整安全区，否则 env(safe-area-inset-top)
    // 恒为 0，导致 sticky header 仍贴在状态栏下方（重叠 bug 根因）。
    // 安全区改由 CSS env(safe-area-inset-top) 显式处理
    contentInset: 'never',
    allowsLinkPreview: false,
    // 允许从 WebView 打开外链（如隐私政策、服务条款）
    scrollEnabled: true,
  },

  plugins: {
    SplashScreen: {
      // 启动闪屏显示时长（毫秒）
      launchShowDuration: 2000,
      // 自动隐藏（false 时需要代码手动调用 SplashScreen.hide()）
      launchAutoHide: true,
      // 背景色（16 进制，含 alpha），配合品牌视觉
      backgroundColor: '#FFFFFFFF',
      // iOS 特定
      iosSpinnerStyle: 'small',
      spinnerColor: '#000000',
      // 启动时显示 loading 菊花
      showSpinner: false,
    },

    StatusBar: {
      // 状态栏覆盖 WebView（保持系统时间/信号/电池可见）；header 与
      // 状态栏不重叠改由 CSS env(safe-area-inset-top) 给 header 留白
      overlaysWebView: true,
      // Capacitor 反直觉：Style.Light = 浅色背景配【深色/黑色】图标。
      // App 顶部为浅色，故用 LIGHT 让时间/电池显示为深色，清晰可见
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
    },

    // 未来启用推送时取消注释
    // PushNotifications: {
    //   presentationOptions: ['badge', 'sound', 'alert'],
    // },
  },
}

export default config
