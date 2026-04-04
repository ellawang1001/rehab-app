import React from 'react'

interface PrivacyModalProps {
  onClose: () => void
}

export default function PrivacyModal({ onClose }: PrivacyModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-lg w-[95%] max-w-2xl max-h-[85vh] overflow-y-auto p-4 sm:p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">隐私政策</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
        </div>
        <div className="space-y-4 text-gray-700">
          <p><strong>1. 信息收集</strong></p>
          <p>我们收集您在使用康复助手服务时提供的个人信息，包括姓名、电子邮件、手术信息、康复进度等，以为您提供个性化的康复计划。</p>

          <p><strong>2. 信息使用</strong></p>
          <p>我们使用收集的信息来生成专属康复计划、追踪您的训练进度、发送训练提醒，并持续优化服务质量。</p>

          <p><strong>3. 信息保护</strong></p>
          <p>我们采取严格的安全措施保护您的个人信息，未经授权不会向任何第三方披露。</p>

          <p><strong>4. 用户权利</strong></p>
          <p>您有权访问、更正、删除您的个人信息，也可以随时注销账户。</p>

          <p><strong>5. 政策更新</strong></p>
          <p>我们可能会不时更新本隐私政策，并在页面上发布更新版本。</p>
        </div>
      </div>
    </div>
  )
}
