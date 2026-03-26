import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth';
import { resolveApiBaseUrl } from '@/lib/runtime-url';

export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.request.use((config) => {
  const rawState = localStorage.getItem('chat-im-auth');
  if (!rawState) {
    return config;
  }

  const parsedState = JSON.parse(rawState) as { accessToken?: string };
  if (parsedState.accessToken) {
    config.headers.Authorization = `Bearer ${parsedState.accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const authStore = useAuthStore();
    const requestConfig = error.config as RetryableRequestConfig | undefined;
    const requestUrl = requestConfig?.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh');

    if (error.response?.status !== 401 || !requestConfig || requestConfig._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    requestConfig._retry = true;
    const nextAccessToken = await authStore.refreshTokens();
    if (!nextAccessToken) {
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
      return Promise.reject(error);
    }

    if (requestConfig.headers.set) {
      requestConfig.headers.set('Authorization', `Bearer ${nextAccessToken}`);
    } else {
      requestConfig.headers.Authorization = `Bearer ${nextAccessToken}`;
    }

    return apiClient(requestConfig);
  },
);
