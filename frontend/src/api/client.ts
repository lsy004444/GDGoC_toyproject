import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim(),
  timeout: 10000,
  allowAbsoluteUrls: false,
})
