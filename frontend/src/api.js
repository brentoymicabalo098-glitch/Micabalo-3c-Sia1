const API_ROOT = '/api/'

async function request(path, options = {}) {
  const { body, headers = {}, ...rest } = options
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData

  const response = await fetch(`${API_ROOT}${path}`, {
    credentials: 'same-origin',
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isFormData
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...headers,
    },
    ...(body !== undefined ? { body } : {}),
  })

  const contentType = response.headers.get('content-type') || ''
  let data = null

  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null)
  } else {
    const text = await response.text().catch(() => '')
    data = text ? { error: text.slice(0, 400) } : null
  }

  if (!response.ok) {
    const message =
      data?.error ||
      data?.message ||
      `Request failed with HTTP ${response.status}`

    const error = new Error(message)
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export const api = {
  get: (path) => request(path, { cache: 'no-store' }),
  post: (path, value) =>
    request(path, { method: 'POST', body: JSON.stringify(value) }),
  put: (path, value) =>
    request(path, { method: 'PUT', body: JSON.stringify(value) }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) =>
    request(path, { method: 'POST', body: formData }),
}