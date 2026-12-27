import { Router } from 'express';
import { createRequire } from 'node:module';
import { z } from 'zod';
import validate from '../middlewares/validate.js';

const questions = createRequire(import.meta.url)('../data/questions.json');

// Same list as CONTRAINDICATION_QUESTIONS in the frontend. To be confirmed by the medical team.
const CONTRAINDICATIONS = [2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 22,
  24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];

const body = z.object({
  answers: z.record(z.string(), z.enum(['Oui', 'Non'])).refine(
    (answers) => questions.every((q) => q.womenOnly || answers[q.numero]),
    'Toutes les questions doivent être renseignées.',
  ),
});

const router = Router();

router.get('/', (_req, res) => res.json(questions));

// Preliminary result only: the physician decides.
router.post('/validate', validate({ body }), (req, res) => {
  const { answers } = req.validated.body;
  // Question 1 ("are you in good health?") is the one where "Non" is the problem.
  const eligible = answers[1] === 'Oui' && !CONTRAINDICATIONS.some((n) => answers[n] === 'Oui');
  res.json({ eligible, details: answers });
});

export default router;
