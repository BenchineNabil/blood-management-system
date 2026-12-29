// ─── Bag service ───
import { apiRequest } from './apiClient';
import type { BagAPI } from '@/types';

export type BagCreatePayload = Omit<BagAPI, 'id'>;

export const bagService = {
  getAll: (): Promise<BagAPI[]> => apiRequest<BagAPI[]>('/bags'),

  create: (payload: BagCreatePayload): Promise<BagAPI> =>
    apiRequest<BagAPI>('/bags', { method: 'POST', body: JSON.stringify(payload) }),

  issue: (id: number, dateSortie: string, service: string): Promise<BagAPI> =>
    apiRequest<BagAPI>(`/bags/${id}/issue`, {
      method: 'PATCH',
      body: JSON.stringify({ dateSortie, service }),
    }),
};
