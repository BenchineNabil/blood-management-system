import { Router } from 'express';
import { z } from 'zod';
import validate from '../middlewares/validate.js';
import * as c from '../controllers/donors.controller.js';
import { BLOOD_TYPES, isoDate } from '../utils/schemas.js';
import { latestToday } from '../utils/dates.js';

const name = z.string().trim().min(1, 'champ obligatoire').max(100);

const donor = z.object({
  first_name: name,
  last_name: name,
  date_of_birth: isoDate.refine((d) => d <= latestToday(), 'date dans le futur'),
  sex: z.enum(['M', 'F']),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(30),
  blood_type: z.enum(BLOOD_TYPES).nullable(),
});

const createBody = donor.partial({ address: true, phone: true, blood_type: true });

// Accepts "12" or "DR-000012".
const params = z.object({
  donorNumber: z
    .string()
    .regex(/^(DR-)?\d+$/i, 'numéro de donneur invalide')
    .transform((v) => Number(v.replace(/^DR-/i, ''))),
});

const router = Router();

router.get('/', c.getAll);
router.get('/:donorNumber/donations', validate({ params }), c.getDonations);
router.get('/:donorNumber', validate({ params }), c.getOne);
router.post('/', validate({ body: createBody }), c.create);
router.put('/:donorNumber', validate({ params, body: donor.partial() }), c.update);

export default router;
