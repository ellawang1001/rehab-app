// Only overseas releases opt in. Other builds keep their existing language behavior.
export const ENGLISH_ONLY = import.meta.env.MODE !== 'production.cn' &&
  (import.meta.env.MODE === 'production.overseas' || import.meta.env.VITE_ENGLISH_ONLY === 'true')
