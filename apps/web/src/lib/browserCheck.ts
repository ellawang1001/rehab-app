/**
 * 浏览器兼容性检测
 *
 * 检测项目：
 * 1. localStorage - 应用核心依赖（认证 Token、数据缓存）
 * 2. cookie - 备用存储
 */

export interface CheckResult {
  name: string
  pass: boolean
  critical: boolean
  message: string
}

/**
 * 检测 localStorage 是否真正可用
 * 隐私模式可能不抛错但数据无法持久化
 */
function checkLocalStorage(): CheckResult {
  try {
    const testKey = '__browser_check__'
    const testValue = 'test_' + Date.now()

    // 步骤 1: 写入
    localStorage.setItem(testKey, testValue)

    // 步骤 2: 立即读取验证
    const readValue = localStorage.getItem(testKey)

    // 步骤 3: 清理测试数据
    localStorage.removeItem(testKey)

    // 隐私模式特征：写入成功但读不到，或读到不同的值
    if (readValue !== testValue) {
      return {
        name: 'localStorage',
        pass: false,
        critical: true,
        message: '存储功能不可用，数据无法保存'
      }
    }

    return {
      name: 'localStorage',
      pass: true,
      critical: true,
      message: ''
    }
  } catch (e) {
    // 旧版隐私模式直接抛错
    return {
      name: 'localStorage',
      pass: false,
      critical: true,
      message: e instanceof Error ? e.message : '存储功能不可用'
    }
  }
}

/**
 * 检测 Cookie 是否可用（备用检测）
 */
function checkCookie(): CheckResult {
  try {
    const testKey = '__browser_check_cookie__'
    const testValue = Date.now().toString()

    // 尝试设置 Cookie
    document.cookie = `${testKey}=${testValue}; path=/; max-age=60`

    // 读取验证
    const cookieExists = document.cookie.includes(testKey)

    // 清理
    document.cookie = `${testKey}=; path=/; max-age=0`

    if (!cookieExists) {
      return {
        name: 'cookie',
        pass: false,
        critical: false,
        message: 'Cookie 功能不可用'
      }
    }

    return {
      name: 'cookie',
      pass: true,
      critical: false,
      message: ''
    }
  } catch (e) {
    return {
      name: 'cookie',
      pass: false,
      critical: false,
      message: e instanceof Error ? e.message : 'Cookie 功能不可用'
    }
  }
}

/**
 * 执行所有浏览器兼容性检测
 *
 * @returns 检测结果
 */
export function checkBrowserCompatibility(): {
  pass: boolean
  results: CheckResult[]
  criticalFailures: CheckResult[]
} {
  const results: CheckResult[] = []

  // 执行所有检测
  results.push(checkLocalStorage())
  results.push(checkCookie())

  // 筛选关键失败项
  const criticalFailures = results.filter(r => r.critical && !r.pass)

  return {
    pass: criticalFailures.length === 0,
    results,
    criticalFailures
  }
}

/**
 * 获取检测失败的友好提示
 */
export function getFailureMessage(result: CheckResult): string {
  switch (result.name) {
    case 'localStorage':
      return '检测到您正在使用 Safari 隐私模式（或类似隐私保护模式），该模式下存储功能受限，应用无法正常运行。'
    case 'cookie':
      return 'Cookie 功能不可用，部分功能可能受限。'
    default:
      return result.message
  }
}
