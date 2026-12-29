// ─── Stats service ───
import { apiRequest } from './apiClient';
import type { StatsResponse } from '@/types';

export const statsService = {
  get: (du: string, au: string): Promise<StatsResponse> =>
    apiRequest<StatsResponse>(`/stats?${new URLSearchParams({ du, au })}`),
};
