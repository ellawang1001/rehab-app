# GymLog iOS 构建 · 上架指南

> 本文档面向在 Mac（物理或云）上打包 iOS App 的流程。代码开发在 Windows/Linux 完成，**只有最后的 Xcode 打包和 App Store Connect 上传必须在 Mac 上做**。

---

## 📋 前置条件

1. **Apple Developer Program** 账号 $99/年 · 已激活
2. **Mac 环境**（任一即可）
   - 物理 Mac（macOS 13+）
   - 云 Mac（MacinCloud / MacStadium / AWS EC2 Mac）
3. Mac 上已装：
   - Xcode 15+（App Store 免费下载）
   - CocoaPods (`sudo gem install cocoapods`)
   - Node 20+ + npm
   - Git

---

## 🏷️ App 身份信息（固定值，勿修改）

| 字段 | 值 |
|------|---|
| Bundle ID | `cn.gymlog.app` |
| App Name | GymLog |
| 显示名称 | GymLog（或中文名"训练记录"）|

---

## 🚀 首次打包流程（逐步）

### 1. 拉取最新代码

```bash
git clone https://github.com/zwshbb/rehab-app.git
cd rehab-app
npm install --workspaces
```

### 2. 构建前端产物（海外版 / 国内版任选）

```bash
cd apps/web

# 海外版（连 Railway API）- 提交美国/日本等非中国区 App Store
npm run cap:sync:overseas

# OR 国内版（连 api.gymlog.cn）- 提交中国区 App Store
# 注意：国内版只有 ICP 备案通过后 API 才真正可用
npm run cap:sync:cn
```

`cap:sync` 做了两件事：
1. `vite build` 构建前端到 `dist/`
2. `npx cap sync ios` 把 dist/ 拷贝到 `ios/App/App/public/`，并更新原生项目插件配置

### 3. 安装 iOS 原生依赖

```bash
cd ios/App
pod install
```

**这一步必须在 Mac 上做**。CocoaPods 会下载所有 Capacitor 插件的 iOS 原生实现。

### 4. 打开 Xcode 工作区

```bash
open App.xcworkspace
```

⚠️ 注意：是 **`.xcworkspace`**（有 CocoaPods 集成）不是 `.xcodeproj`。

### 5. Xcode 内配置

在 Xcode 左侧选中 "App" → "Signing & Capabilities"：

1. **Team**：选你的 Apple Developer 账号对应的 Team
2. **Bundle Identifier**：`cn.gymlog.app`（应该已自动填好）
3. **Signing**：勾选 "Automatically manage signing"

### 6. 测试（选做 · 推荐）

- 在 Xcode 左上方选一个模拟器（如 iPhone 15 Pro）
- 点 ▶️ Run
- 如果 App 正常启动 → 证明集成成功
- 测试登录、打卡、AI Coach 等核心流程

### 7. Archive 打包

- Xcode 左上方**设备选成 "Any iOS Device (arm64)"**（不是模拟器）
- 菜单 → Product → **Archive**
- 等 2-5 分钟编译
- 完成后自动打开 Organizer 窗口

### 8. 上传到 App Store Connect

在 Organizer 里：
1. 选中刚生成的 Archive
2. 点 **Distribute App**
3. 选 **App Store Connect**
4. 选 **Upload**
5. 一路 Next（签名用自动、符号文件包含）
6. 上传完成（需要几分钟）

### 9. App Store Connect 侧配置

登录 https://appstoreconnect.apple.com：

1. 点 **My Apps** → **"+"** → **New App**
2. 填写：
   - Platform: iOS
   - Name: GymLog（或中文"训练记录"）
   - Primary Language: 简体中文 / 英文（按主目标用户定）
   - Bundle ID: 选 `cn.gymlog.app`
   - SKU: `gymlog-ios-001`（你自己记账用，随便填）
3. 填 **App Information**：
   - Category: Health & Fitness（健康与健身）
   - Secondary Category: 可选 Lifestyle
4. 填 **Pricing and Availability**：
   - Free / 选择地区
5. 填 **App Privacy**：
   - 按 `apps/web/ios/App/App/PrivacyInfo.xcprivacy` 里声明的类型对应勾选
6. 填 **Version 1.0.0** 信息：
   - 描述
   - 关键词
   - 截图（iPhone 6.7" / 6.1" / 5.5" 各一套）
   - 隐私政策 URL: `https://gymlog.cn/privacy`
7. 选择刚上传的 Build
8. **Submit for Review**

审核周期：**通常 1-3 天**，偶尔 1 周。被拒会给理由，修改后重新提交。

---

## 🔄 后续迭代流程（更新 App）

```bash
# 1. 改代码（Windows 上也行）
# 2. 提 PR / 合并到 main
# 3. 在 Mac 上：
cd apps/web
git pull
npm run cap:sync:overseas   # 或 :cn
cd ios/App && pod install   # 仅在 Capacitor 版本变时必须
open App.xcworkspace

# 4. Xcode 里：
#    - 更新版本号（General → Version / Build）
#    - Archive → Distribute → Upload
# 5. App Store Connect 创建新版本 → Submit
```

---

## 🐛 常见问题

### `pod install` 报错 "No such module"
- 确保 `npm run cap:sync` 先跑过一次（Capacitor 才把插件信息写进去）
- 删除 `ios/App/Pods/` 和 `Podfile.lock` 后重跑 `pod install`

### Xcode 报 "Signing for 'App' requires development team"
- Signing & Capabilities 里没选 Team
- 确认 Apple Developer 账号在 Xcode → Preferences → Accounts 里登录过

### App Store Connect 提示 Privacy Manifest 缺失
- 确认 `ios/App/App/PrivacyInfo.xcprivacy` 存在
- 如果有新加的 Capacitor 插件，它们各自的 xcprivacy 也要包含（`pod install` 通常自动处理）

### App 启动空白页
- 确认 `dist/` 里有构建产物（`cap sync` 前必须 `vite build`）
- 检查 `capacitor.config.ts` 的 `webDir` 指向 `dist`

### "无法连接 API"
- 海外版：确认 `VITE_API_URL=https://rehab-app-production.up.railway.app`
- 国内版：确认 `VITE_API_URL=https://api.gymlog.cn`（且备案通过 + API 部署就绪）

---

## 📚 参考

- Capacitor 官方文档：https://capacitorjs.com/docs/ios
- Apple Privacy Manifest：https://developer.apple.com/documentation/bundleresources/privacy_manifest_files
- App Store Review Guidelines：https://developer.apple.com/app-store/review/guidelines/
