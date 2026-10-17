import { ENGLISH_ONLY } from './language-policy'

const errorMessages: Record<string, string> = {
      '无效的令牌或令牌已过期': 'Your session has expired. Please log in again.',
      '未授权：请提供访问令牌': 'Please log in to continue.',
      '邮箱、验证码和新密码都是必填项': 'Email, code and new password are required.',
      '验证码无效或已过期，请重新获取': 'The code is invalid or expired. Please request a new code.',
      '验证码已过期，请重新获取': 'The code has expired. Please request a new code.',
      '尝试次数过多，请重新获取验证码': 'Too many attempts. Please request a new code.',
      '验证码错误': 'Incorrect verification code.',
      // 认证相关
      '邮箱和密码是必填项': 'Email and password are required',
      '邮箱格式不正确': 'Invalid email format',
      '密码长度至少为 5 位': 'Password must be at least 5 characters',
      '该邮箱已被注册': 'This email is already registered',
      '邮箱或密码错误': 'Invalid email or password',
      '未授权': 'Unauthorized',
      '用户不存在': 'User not found',
      // 删除账号
      '请输入密码以确认删除': 'Please enter your password to confirm deletion',
      '密码错误': 'Incorrect password',
      '管理员账号不能自助删除': 'Administrator accounts cannot be self-deleted',
      // 必填字段验证
      '缺少必填字段': 'Missing required fields',
      '模板 ID 是必填项': 'Template ID is required',
      '恢复类型和起始日是必填项': 'Recovery type and start date are required',
      '记录日期是必填项': 'Record date is required',
      '动作 ID、开始周数和结束周数是必填项': 'Exercise ID, start week and end week are required',
      '中文标题是必填项': 'Chinese title is required',
      '恢复起始日和模板 ID 是必填项': 'Recovery start date and template ID are required',
      '请指定要删除的动作 ID': 'Please specify the exercise ID to delete',
      '这不是一个健身计划模板': 'This is not a fitness plan template',
      // 数值验证
      '开始周数不能大于结束周数': 'Start week cannot be greater than end week',
      '周数必须在 0-52 之间': 'Weeks must be between 0-52',
      // 业务逻辑
      '只能为已完成的康复计划输入恢复程度': 'Recovery level can only be entered for completed rehab plans',
      // 限流
      '请求过于频繁，请稍后再试': 'Too many requests, please try again later',
      // 文件上传
      '请选择要上传的图片': 'Please select an image to upload',
      '只允许上传图片文件（jpg/png/webp/gif）': 'Only image files are allowed (jpg/png/webp/gif)',
      '文件大小超过限制': 'File size exceeds the limit',
      '上传失败': 'Upload failed',
      '批量上传失败': 'Batch upload failed',
      // 通用错误
      '服务器错误': 'Server error',
      '请求失败': 'Request failed',
    }

export function displayError(message: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const text = typeof message === 'string' ? message : ''
  if (!ENGLISH_ONLY) return text || fallback
  return errorMessages[text] || (/[\u3400-\u9fff]/.test(text) ? fallback : text || fallback)
}

export class ApiError extends Error {
  constructor(public status: number, public rawMessage: string, message: string) {
    super(displayError(message))
    this.name = 'ApiError'
  }
}

export function translateLegacyError(message: string): string {
  return errorMessages[message] || message
}
