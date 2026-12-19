import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export async function mutate(method, url, data) {
  const { data: csrfResponse } = await api.get('/auth/csrf')
  return api.request({
    method,
    url,
    data,
    headers: { 'x-csrf-token': csrfResponse.data.csrfToken },
  })
}

export function getErrorMessage(error) {
  const code = error?.response?.data?.error?.code
  if (code === 'ETHERSCAN_NOT_CONFIGURED') {
    return 'Etherscan is not configured on this server. Ask the administrator to add an API key before syncing.'
  }
  if (code === 'ETHERSCAN_RATE_LIMIT') return 'Etherscan rate limit reached. Try syncing again later.'
  if (code === 'ETHERSCAN_TIMEOUT') return 'Etherscan did not respond in time. Try again.'
  if (code === 'DUPLICATE_RESOURCE') return 'This resource already exists.'
  if (code === 'EMAIL_IN_USE') return 'An account with this email already exists.'
  if (code === 'INVALID_WALLET_ADDRESS') return 'Enter a valid Ethereum address.'
  return error?.response?.data?.error?.message || error?.message || 'Something went wrong. Please try again.'
}

export default api
