# GymLog iOS Build · Release Guide

> This document covers the process of packaging the iOS App on a Mac (physical or cloud). Code development is done on Windows/Linux; **only the final Xcode packaging and App Store Connect upload must be done on a Mac**.

---

## 📋 Prerequisites

1. **Apple Developer Program** account $99/year · activated
2. **Mac environment** (any one works)
   - Physical Mac (macOS 13+)
   - Cloud Mac (MacinCloud / MacStadium / AWS EC2 Mac)
3. Installed on the Mac:
   - Xcode 15+ (free download from the App Store)
   - CocoaPods (`sudo gem install cocoapods`)
   - Node 20+ + npm
   - Git

---

## 🏷️ App Identity Info (fixed values, do not modify)

| Field | Value |
|------|---|
| Bundle ID | `cn.gymlog.app` |
| App Name | GymLog |
| Display Name | GymLog (or the Chinese name "训练记录") |

---

## 🚀 First-Time Packaging Process (step by step)

### 1. Pull the Latest Code

```bash
git clone https://github.com/zwshbb/rehab-app.git
cd rehab-app
npm install --workspaces
```

### 2. Build the Frontend Artifact (overseas version / China version, your choice)

```bash
cd apps/web

# Overseas version (connects to Railway API) - submit to non-China App Store regions like the US/Japan
npm run cap:sync:overseas

# OR China version (connects to api.gymlog.cn) - submit to the China App Store
# Note: the China version's API only becomes truly usable after ICP filing approval
npm run cap:sync:cn
```

`cap:sync` does two things:
1. `vite build` builds the frontend into `dist/`
2. `npx cap sync ios` copies dist/ into `ios/App/App/public/` and updates the native project plugin configuration

### 3. Install iOS Native Dependencies

```bash
cd ios/App
pod install
```

**This step must be done on a Mac**. CocoaPods downloads the iOS native implementations of all Capacitor plugins.

### 4. Open the Xcode Workspace

```bash
open App.xcworkspace
```

⚠️ Note: it's **`.xcworkspace`** (which has CocoaPods integration), not `.xcodeproj`.

### 5. Configure Inside Xcode

In the left panel of Xcode, select "App" → "Signing & Capabilities":

1. **Team**: select the Team corresponding to your Apple Developer account
2. **Bundle Identifier**: `cn.gymlog.app` (should already be auto-filled)
3. **Signing**: check "Automatically manage signing"

### 6. Test (optional · recommended)

- Select a simulator in the top-left of Xcode (e.g. iPhone 15 Pro)
- Click ▶️ Run
- If the App launches normally → integration succeeded
- Test core flows like login, check-in, AI Coach, etc.

### 7. Archive Packaging

- In the top-left of Xcode, **set the device to "Any iOS Device (arm64)"** (not a simulator)
- Menu → Product → **Archive**
- Wait 2-5 minutes for compilation
- The Organizer window opens automatically when done

### 8. Upload to App Store Connect

In the Organizer:
1. Select the Archive you just generated
2. Click **Distribute App**
3. Select **App Store Connect**
4. Select **Upload**
5. Click Next all the way through (automatic signing, include symbol files)
6. Upload complete (takes a few minutes)

### 9. App Store Connect Side Configuration

Log in to https://appstoreconnect.apple.com:

1. Click **My Apps** → **"+"** → **New App**
2. Fill in:
   - Platform: iOS
   - Name: GymLog (or the Chinese "训练记录")
   - Primary Language: Simplified Chinese / English (depending on your primary target users)
   - Bundle ID: select `cn.gymlog.app`
   - SKU: `gymlog-ios-001` (for your own bookkeeping, fill in anything)
3. Fill in **App Information**:
   - Category: Health & Fitness
   - Secondary Category: optional Lifestyle
4. Fill in **Pricing and Availability**:
   - Free / select regions
5. Fill in **App Privacy**:
   - Check the corresponding types declared in `apps/web/ios/App/App/PrivacyInfo.xcprivacy`
6. Fill in **Version 1.0.0** info:
   - Description
   - Keywords
   - Screenshots (one set each for iPhone 6.7" / 6.1" / 5.5")
   - Privacy Policy URL: `https://gymlog.cn/privacy`
7. Select the Build you just uploaded
8. **Submit for Review**

Review cycle: **usually 1-3 days**, occasionally 1 week. If rejected, a reason is given; fix it and resubmit.

---

## 🔄 Subsequent Iteration Process (updating the App)

```bash
# 1. Change the code (Windows works too)
# 2. Submit a PR / merge into main
# 3. On the Mac:
cd apps/web
git pull
npm run cap:sync:overseas   # or :cn
cd ios/App && pod install   # only required when the Capacitor version changes
open App.xcworkspace

# 4. In Xcode:
#    - Update the version number (General → Version / Build)
#    - Archive → Distribute → Upload
# 5. Create a new version in App Store Connect → Submit
```

---

## 🐛 FAQ

### `pod install` errors with "No such module"
- Make sure `npm run cap:sync` has been run at least once first (so Capacitor writes the plugin info in)
- Delete `ios/App/Pods/` and `Podfile.lock`, then rerun `pod install`

### Xcode reports "Signing for 'App' requires development team"
- No Team selected in Signing & Capabilities
- Confirm the Apple Developer account is logged in under Xcode → Preferences → Accounts

### App Store Connect indicates the Privacy Manifest is missing
- Confirm `ios/App/App/PrivacyInfo.xcprivacy` exists
- If there are newly added Capacitor plugins, their respective xcprivacy files must also be included (`pod install` usually handles this automatically)

### App launches to a blank page
- Confirm there is a build artifact in `dist/` (`vite build` is required before `cap sync`)
- Check that `webDir` in `capacitor.config.ts` points to `dist`

### "Cannot connect to API"
- Overseas version: confirm `VITE_API_URL=https://rehab-app-production.up.railway.app`
- China version: confirm `VITE_API_URL=https://api.gymlog.cn` (and filing approved + API deployment ready)

---

## 📚 References

- Capacitor official docs: https://capacitorjs.com/docs/ios
- Apple Privacy Manifest: https://developer.apple.com/documentation/bundleresources/privacy_manifest_files
- App Store Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
