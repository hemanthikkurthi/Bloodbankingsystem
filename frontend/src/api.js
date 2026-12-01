const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path) {
    return `${API_BASE_URL}${path}`;
}

export async function request(path, options = {}) {
    const response = await fetch(apiUrl(path), {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const text = await response.text();
    if (!response.ok) {
        throw new Error(text || `${response.status} ${response.statusText}`);
    }

    return text ? parseResponse(text) : null;
}

export function parseResponse(response) {
    try {
        return JSON.parse(response);
    } catch {
        const [code, ...message] = response.split('::');
        return message.length ? { code, message: message.join('::').trim() } : response;
    }
}

export function responseMessage(response) {
    if (response && typeof response === 'object' && 'message' in response) {
        return response.message;
    }
    return typeof response === 'string' ? response : '';
}

export function responseSucceeded(response) {
    return response?.code === '200' || (typeof response === 'string' && response.startsWith('200::'));
}

export function setSession(name, value, days = 1) {
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/${secure}`;
}

export function getSession(name) {
    const cookie = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`));
    return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : '';
}
