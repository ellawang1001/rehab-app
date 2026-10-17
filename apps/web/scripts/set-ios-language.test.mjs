import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { localizePermissionDescriptions } from './set-ios-language.mjs'

const original = readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8')
test('overseas permissions are English and preserve all unrelated plist entries', () => {
  const english = localizePermissionDescriptions(original, 'en')
  assert.match(english, /GymLog uses your camera/)
  assert.match(english, /GymLog accesses your photo library/)
  const omitDescriptions = value => value.replace(/(<key>NS(?:Camera|PhotoLibrary)UsageDescription<\/key>\s*<string>)[^<]*(<\/string>)/g, '$1$2')
  assert.equal(omitDescriptions(english), omitDescriptions(original))
  assert.equal(localizePermissionDescriptions(english, 'en'), english)
})
test('switching back to the China build restores its permission text', () => {
  const chinese = localizePermissionDescriptions(localizePermissionDescriptions(original, 'en'), 'zh')
  assert.match(chinese, /需要使用相机/)
  assert.match(chinese, /需要访问相册/)
})
test('invalid or incomplete native configuration fails before writing', () => {
  assert.throws(() => localizePermissionDescriptions(original, 'fr'), /Expected language/)
  assert.throws(() => localizePermissionDescriptions('<plist/>', 'en'), /Missing permission key/)
})
