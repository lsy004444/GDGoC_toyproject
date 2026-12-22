import { api, unwrap, type ApiResponse } from './client'
import { listingsPath } from './listings'

export async function setLiked(id: string, liked: boolean) {
    const url = listingsPath + '/' + id + '/like'
    const result = liked
        ? await api.post<ApiResponse<{ liked: boolean }>>(url, null, { requiresAuth: true })
        : await api.delete<ApiResponse<{ liked: boolean }>>(url, { requiresAuth: true })
    return unwrap(result.data).liked
}