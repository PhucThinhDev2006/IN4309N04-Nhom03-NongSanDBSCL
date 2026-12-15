import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthSession } from '../types/api';

const STORAGE_KEY = 'dbscl_auth_session';
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5266';

export function loadSession(): AuthSession | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
        return null;
    }
}

export function saveSession(session: AuthSession | null): void {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
}

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

// Tự động gắn Bearer AccessToken vào mọi request
api.interceptors.request.use((config) => {
    const session = loadSession();
    if (session?.accessToken) {
        config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
});

// Tự động gọi /api/auth/refresh khi AccessToken hết hạn (401) rồi thử lại request cũ 1 lần
api.interceptors.response.use(
    (res) => res,
    async (err: AxiosError) => {
        const original = err.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
        const session = loadSession();

        if (err.response?.status === 401 && original && !original._retry && session?.refreshToken) {
        original._retry = true;
        try {
            const { data } = await axios.post<AuthSession>(`${API_BASE_URL}/api/auth/refresh`, {
            userId: session.userId,
            refreshToken: session.refreshToken,
            });
            saveSession(data);
            original.headers.Authorization = `Bearer ${data.accessToken}`;
            return api(original);
        } catch {
            saveSession(null);
            window.location.href = '/dang-nhap';
        }
        }
        return Promise.reject(err);
    }
);

// Trích xuất thông báo lỗi tiếng Việt từ ProblemDetails (RFC 7807) của Backend
export function getErrorMessage(err: unknown): string {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data as { detail?: string; title?: string } | undefined;
        return data?.detail ?? data?.title ?? err.message;
    }
    return err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.';
}