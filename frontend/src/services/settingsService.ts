// ─── Settings service ───
import { apiRequest } from './apiClient';
import type { Settings } from '@/types';

export const settingsService = {
  get: (): Promise<Settings> => apiRequest<Settings>('/settings'),

  update: (data: Settings): Promise<Settings> =>
    apiRequest<Settings>('/settings', { method: 'PUT', body: JSON.stringify(data) }),
};
