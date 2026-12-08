export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function getErrorMessage(payload, status) {
  if (typeof payload === 'string' && payload.trim()) return payload;
  if (payload && typeof payload === 'object') {
    if (typeof payload.message === 'string' && payload.message.trim()) return payload.message;
    if (typeof payload.error === 'string' && payload.error.trim()) return payload.error;
  }
  return `Request failed with status ${status}.`;
}

export function createApiClient(baseUrl) {
  const apiBaseUrl = typeof baseUrl === 'string' ? baseUrl.replace(/\/+$/, '') : '';

  return async function apiRequest(path, { token, method = 'GET', body, signal } = {}) {
    if (!apiBaseUrl) {
      throw new Error('VITE_API_URL is not configured. Set it in frontend/.env.');
    }

    const headers = new Headers({ Accept: 'application/json' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const response = await fetch(`${apiBaseUrl}/${String(path).replace(/^\/+/, '')}`, {
      method,
      headers,
      signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const contentType = response.headers.get('content-type') || '';
    const responseBody = response.status === 204
      ? null
      : contentType.includes('application/json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
      throw new ApiError(getErrorMessage(responseBody, response.status), response.status, responseBody);
    }

    return responseBody;
  };
}

export const apiRequest = createApiClient(import.meta.env?.VITE_API_URL);
