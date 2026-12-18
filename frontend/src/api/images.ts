import { api, unwrap, type ApiResponse } from './client'

export async function uploadImage(file: File, signal: AbortSignal) {
  const body = new FormData()
  body.append('file', file)
  const response = await api.post<ApiResponse<{ url: string }>>('/images', body, {
    requiresAuth: true, signal, timeout: 30000,
  })
  const { url } = unwrap(response.data)
  if (!url || !['http:', 'https:'].includes(new URL(url).protocol)) {
    throw new Error('사진 주소를 확인해주세요.')
  }
  return url
}
