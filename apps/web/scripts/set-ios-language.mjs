import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const descriptions = {
  en: {
    NSCameraUsageDescription: 'GymLog uses your camera to check your exercise form. Video is processed on your device and is not saved or uploaded.',
    NSPhotoLibraryUsageDescription: 'GymLog accesses your photo library when you choose to upload a training photo.',
  },
  zh: {
    NSCameraUsageDescription: 'GymLog 需要使用相机完成训练姿态识别，帮助你检查动作是否标准。视频不会保存或上传，仅在本设备实时处理。',
    NSPhotoLibraryUsageDescription: 'GymLog 在你选择上传训练记录图片时需要访问相册。',
  },
}

export function localizePermissionDescriptions(plist, language) {
  if (!Object.hasOwn(descriptions, language)) throw new Error('Expected language en or zh')
  let result = plist
  for (const [key, text] of Object.entries(descriptions[language])) {
    const pattern = new RegExp(`(<key>${key}</key>\\s*<string>)[^<]*(</string>)`)
    if (!pattern.test(result)) throw new Error(`Missing permission key: ${key}`)
    result = result.replace(pattern, (_, before, after) => before + text + after)
  }
  return result
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../ios/App/App/Info.plist', import.meta.url)
  const result = localizePermissionDescriptions(readFileSync(file, 'utf8'), process.argv[2])
  writeFileSync(file, result)
}
