/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENGLISH_ONLY?: string
  readonly VITE_API_URL: string
  readonly DEV: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
