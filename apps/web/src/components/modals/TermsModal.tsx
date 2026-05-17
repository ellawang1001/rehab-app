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
          <p>本应用是一款个人训练记录工具，提供训练计划记录、训练进度追踪、训练提醒等功能，帮助您管理日常训练。</p>

          <p><strong>2. 用户责任</strong></p>
          <p>用户应根据自身情况安排训练强度，注意训练安全。如训练过程中身体出现不适，应立即停止训练。</p>

          <p><strong>3. 免责声明</strong></p>
          <p>本平台所提供的训练内容仅供参考。因用户使用过程中的任何意外或损失，本平台不承担责任。</p>

          <p><strong>4. 知识产权</strong></p>
          <p>本平台所有内容、设计、代码均受版权保护，未经授权不得转载或使用。</p>
        </div>
      </div>
    </div>
  )
}
