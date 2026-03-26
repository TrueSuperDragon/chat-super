import {defineStore} from 'pinia';
import axios from 'axios';
import {computed, ref} from 'vue';
import {apiClient} from '@/lib/api';
import type {UserProfile} from '@/types';

interface AuthTokensResponse {
    accessToken: string;
    refreshToken: string;
}

interface RegisterPayload {
    loginId: string;
    displayName: string;
    password: string;
    inviteCode: string;
    avatar?: File | null;
}

interface UpdateProfilePayload {
    displayName: string;
    slogan?: string;
    avatar?: File | null;
}

const STORAGE_KEY = 'chat-im-auth';

interface PersistedAuthState {
    accessToken: string;
    refreshToken: string;
    user: UserProfile | null;
}

const ACCESS_TOKEN_REFRESH_BUFFER_MS = 60_000;

const parseJwtExpiration = (token: string): number | null => {
    try {
        const payloadSegment = token.split('.')[1];
        if (!payloadSegment) {
            return null;
        }

        const normalizedPayload = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
        const paddedPayload = normalizedPayload.padEnd(Math.ceil(normalizedPayload.length / 4) * 4, '=');
        const parsedPayload = JSON.parse(window.atob(paddedPayload)) as { exp?: number };
        return typeof parsedPayload.exp === 'number' ? parsedPayload.exp * 1000 : null;
    } catch {
        return null;
    }
};

export const useAuthStore = defineStore('auth', () => {
    const accessToken = ref<string>('');
    const refreshToken = ref<string>('');
    const user = ref<UserProfile | null>(null);
    let hasFreshProfile = false;
    let refreshPromise: Promise<string | null> | null = null;
    let refreshTimeoutId: number | null = null;

    const isAuthenticated = computed(() => Boolean(accessToken.value && user.value));

    const clearRefreshTimeout = (): void => {
        if (refreshTimeoutId === null) {
            return;
        }

        window.clearTimeout(refreshTimeoutId);
        refreshTimeoutId = null;
    };

    const scheduleTokenRefresh = (): void => {
        clearRefreshTimeout();
        if (!accessToken.value || !refreshToken.value) {
            return;
        }

        const expirationTime = parseJwtExpiration(accessToken.value);
        if (!expirationTime) {
            return;
        }

        const refreshDelay = Math.max(expirationTime - Date.now() - ACCESS_TOKEN_REFRESH_BUFFER_MS, 0);
        refreshTimeoutId = window.setTimeout(() => {
            void refreshTokens();
        }, refreshDelay);
    };

    const hydrate = (): void => {
        const rawState = localStorage.getItem(STORAGE_KEY);
        if (!rawState) {
            return;
        }
        try {
            const parsedState = JSON.parse(rawState) as PersistedAuthState;
            accessToken.value = parsedState.accessToken;
            refreshToken.value = parsedState.refreshToken;
            user.value = parsedState.user
                ? {
                    ...parsedState.user,
                    loginId: parsedState.user.loginId ?? parsedState.user.username,
                }
                : null;
            hasFreshProfile = false;
            scheduleTokenRefresh();
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }
    };

    const persist = (): void => {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                accessToken: accessToken.value,
                refreshToken: refreshToken.value,
                user: user.value,
            }),
        );
    };

    const setUser = (nextUser: UserProfile, options: { fresh?: boolean } = {}): void => {
        user.value = nextUser;
        hasFreshProfile = options.fresh ?? false;
        persist();
    };

    const setTokens = (nextTokens: AuthTokensResponse): void => {
        accessToken.value = nextTokens.accessToken;
        refreshToken.value = nextTokens.refreshToken;
        user.value = null;
        hasFreshProfile = false;
        persist();
        scheduleTokenRefresh();
    };

    const ensureFreshSession = async (): Promise<string | null> => {
        if (!accessToken.value) {
            return null;
        }

        const expirationTime = parseJwtExpiration(accessToken.value);
        if (!expirationTime || expirationTime - Date.now() > ACCESS_TOKEN_REFRESH_BUFFER_MS) {
            return accessToken.value;
        }

        return refreshTokens();
    };

    const login = async (loginId: string, password: string): Promise<void> => {
        const response = await apiClient.post<AuthTokensResponse>('/auth/login', {
            loginId,
            password,
        });
        setTokens(response.data);
        await fetchProfile({force: true});
    };

    const refreshTokens = async (): Promise<string | null> => {
        if (!refreshToken.value) {
            logout();
            return null;
        }
        if (refreshPromise) {
            return refreshPromise;
        }

        refreshPromise = apiClient
            .post<AuthTokensResponse>('/auth/refresh', {
                refreshToken: refreshToken.value,
            })
            .then((response) => {
                accessToken.value = response.data.accessToken;
                refreshToken.value = response.data.refreshToken;
                persist();
                scheduleTokenRefresh();
                return response.data.accessToken;
            })
            .catch(() => {
                logout();
                return null;
            })
            .finally(() => {
                refreshPromise = null;
            });

        return refreshPromise;
    };

    const register = async (payload: RegisterPayload): Promise<void> => {
        const formData = new FormData();
        formData.append('loginId', payload.loginId);
        formData.append('displayName', payload.displayName);
        formData.append('password', payload.password);
        formData.append('inviteCode', payload.inviteCode);
        if (payload.avatar) {
            formData.append('avatar', payload.avatar);
        }

        const response = await apiClient.post<AuthTokensResponse>('/auth/register', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        setTokens(response.data);
        await fetchProfile({force: true});
    };

    const fetchProfile = async (options: { force?: boolean } = {}): Promise<UserProfile | null> => {
        if (!accessToken.value) {
            return null;
        }
        if (user.value && hasFreshProfile && !options.force) {
            return user.value;
        }
        try {
            const response = await apiClient.get<UserProfile>('/users/me');
            setUser(response.data, {fresh: true});
            return response.data;
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                logout();
            }
            throw error;
        }
    };

    const updateProfile = async (payload: UpdateProfilePayload): Promise<UserProfile> => {
        const formData = new FormData();
        formData.append('displayName', payload.displayName);
        formData.append('slogan', payload.slogan?.trim() ?? '');
        if (payload.avatar) {
            formData.append('avatar', payload.avatar);
        }

        const response = await apiClient.patch<UserProfile>('/users/me', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        setUser(response.data, {fresh: true});
        return response.data;
    };

    const logout = (): void => {
        clearRefreshTimeout();
        accessToken.value = '';
        refreshToken.value = '';
        user.value = null;
        hasFreshProfile = false;
        localStorage.removeItem(STORAGE_KEY);
    };

    hydrate();

    return {
        accessToken,
        refreshToken,
        user,
        isAuthenticated,
        login,
        register,
        refreshTokens,
        ensureFreshSession,
        fetchProfile,
        updateProfile,
        logout,
    };
});
