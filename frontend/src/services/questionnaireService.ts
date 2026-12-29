// ─── Questionnaire service ───
import { apiRequest } from './apiClient';
import type { Question } from '@/types';

export interface ValidatePayload {
  answers: Record<number, string>;
}

export interface ValidateResponse {
  eligible: boolean;
  details?: Record<number, string>;
}

export const questionnaireService = {
  getQuestions: (): Promise<Question[]> => apiRequest<Question[]>('/questionnaire'),

  validate: (payload: ValidatePayload): Promise<ValidateResponse> =>
    apiRequest<ValidateResponse>('/questionnaire/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
