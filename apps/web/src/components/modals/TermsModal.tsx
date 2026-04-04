import React from 'react'

interface TermsModalProps {
  onClose: () => void
}

export default function TermsModal({ onClose }: TermsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-lg w-[95%] max-w-2xl max-h-[85vh] overflow-y-auto p-4 sm:p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">服务条款</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
        </div>
        <div className="space-y-4 text-gray-700">
          <p><strong>1. 服务说明</strong></p>
          <p>康复助手提供专业的康复训练指导服务，但不能替代专业医生的诊断和治疗建议。</p>

          <p><strong>2. 用户责任</strong></p>
          <p>用户应如实提供健康信息，并按照康复计划进行训练。如有不适，请立即停止训练并咨询医生。</p>

          <p><strong>3. 免责声明</strong></p>
          <p>因用户未按照指导进行训练或隐瞒健康状况而导致的任何损害，本平台不承担责任。</p>

          <p><strong>4. 知识产权</strong></p>
          <p>本平台所有内容、设计、代码均受版权保护，未经授权不得转载或使用。</p>
        </div>
      </div>
    </div>
  )
}
