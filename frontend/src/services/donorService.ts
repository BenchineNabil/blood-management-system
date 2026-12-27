// ─── Donor service ───
import { apiRequest } from './apiClient';
import type { DonorAPI, DonationAPI } from '@/types';

export type DonorCreatePayload = Omit<DonorAPI, 'donor_id' | 'created_at'>;

export const donorService = {
  getAll: (): Promise<DonorAPI[]> => apiRequest<DonorAPI[]>('/donors'),

  getById: (donorNumber: number): Promise<DonorAPI | undefined> =>
    apiRequest<DonorAPI>(`/donors/${donorNumber}`),

  create: (payload: DonorCreatePayload): Promise<DonorAPI> =>
    apiRequest<DonorAPI>('/donors', { method: 'POST', body: JSON.stringify(payload) }),

  update: (donorNumber: number, payload: Partial<DonorAPI>): Promise<DonorAPI> =>
    apiRequest<DonorAPI>(`/donors/${donorNumber}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDonations: (donorNumber: number): Promise<DonationAPI[]> =>
    apiRequest<DonationAPI[]>(`/donors/${donorNumber}/donations`),
};
