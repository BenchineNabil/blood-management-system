// ─── Donation service ───
import { apiRequest } from './apiClient';
import type { DonationAPI } from '@/types';

export type DonationCreatePayload = Omit<DonationAPI, 'donation_id'>;

export const donationService = {
  getAll: (): Promise<DonationAPI[]> => apiRequest<DonationAPI[]>('/donations'),

  getById: (id: number): Promise<DonationAPI | undefined> =>
    apiRequest<DonationAPI>(`/donations/${id}`),

  create: (payload: DonationCreatePayload): Promise<DonationAPI> =>
    apiRequest<DonationAPI>('/donations', { method: 'POST', body: JSON.stringify(payload) }),
};
