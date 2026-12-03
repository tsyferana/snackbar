import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/utils/constants';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  isCanceled: boolean;

  constructor(message: string, status = 0, details?: unknown, isCanceled = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.isCanceled = isCanceled;
  }
}

export function isRequestAborted(error: unknown): boolean {
  if (error instanceof ApiError && error.isCanceled) return true;
  if (axios.isCancel(error)) return true;
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'CanceledError')) {
    return true;
  }
  return false;
}

type LoadingHook = (delta: 1 | -1) => void;
type UnauthorizedHook = () => void;

let loadingHook: LoadingHook | null = null;
let unauthorizedHook: UnauthorizedHook | null = null;

export function registerApiHooks(hooks: {
  onLoadingChange?: LoadingHook;
  onUnauthorized?: UnauthorizedHook;
}): void {
  if (hooks.onLoadingChange) loadingHook = hooks.onLoadingChange;
  if (hooks.onUnauthorized) unauthorizedHook = hooks.onUnauthorized;
}

export function extractFrenchErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<unknown>;
    const status = axiosErr.response?.status ?? 0;
    const rawData: unknown = axiosErr.response?.data;

    if (rawData && typeof rawData === 'object') {
      const data = rawData as Record<string, unknown>;
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
      if (typeof data.error === 'string' && data.error.trim() && status >= 400) {
        if (data.error !== 'Bad Request' && data.error !== 'Internal Server Error') {
          return data.error;
        }
      }
      if (data.errors && typeof data.errors === 'object') {
        const firstMsg = Object.values(data.errors as Record<string, unknown>).find(
          (v) => typeof v === 'string',
        );
        if (typeof firstMsg === 'string') return firstMsg;
      }
    }

    if (typeof rawData === 'string' && rawData.trim()) {
      return rawData;
    }

    if (!axiosErr.response) {
      return 'Impossible de joindre le serveur Golden Food. Vérifiez la connexion au backend.';
    }

    switch (status) {
      case 400:
        return 'Requête invalide. Vérifiez les informations saisies.';
      case 401:
        return 'Session expirée ou identifiants incorrects. Veuillez vous reconnecter.';
      case 403:
        return 'Accès refusé : vous ne disposez pas des droits nécessaires.';
      case 404:
        return 'Ressource introuvable.';
      case 409:
        return 'Conflit détecté (stock insuffisant ou donnée déjà existante).';
      case 422:
        return 'Données non conformes aux règles métier.';
      default:
        return status >= 500
          ? 'Erreur interne du serveur. Veuillez réessayer dans un instant.'
          : `Erreur réseau (${status}).`;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return 'Une erreur inattendue est survenue.';
}

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const silent = (config as InternalAxiosRequestConfig & { silent?: boolean }).silent;
    if (!silent) {
      loadingHook?.(1);
    }
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    const silent = (error?.config as (InternalAxiosRequestConfig & { silent?: boolean }) | undefined)
      ?.silent;
    if (!silent) {
      loadingHook?.(-1);
    }
    return Promise.reject(new ApiError(extractFrenchErrorMessage(error)));
  },
);

api.interceptors.response.use(
  (response) => {
    const silent = (response.config as InternalAxiosRequestConfig & { silent?: boolean }).silent;
    if (!silent) {
      loadingHook?.(-1);
    }
    return response;
  },
  (error: AxiosError) => {
    const silent = (error.config as (InternalAxiosRequestConfig & { silent?: boolean }) | undefined)
      ?.silent;
    if (!silent) {
      loadingHook?.(-1);
    }
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(new ApiError('Requête annulée.', 0, undefined, true));
    }
    const status = error.response?.status ?? 0;
    const requestUrl = error.config?.url ?? '';
    const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/table');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
      unauthorizedHook?.();
    }

    const message = extractFrenchErrorMessage(error);
    return Promise.reject(new ApiError(message, status, error.response?.data));
  },
);

export default api;
