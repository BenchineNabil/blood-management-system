import { Router } from 'express';
import { z } from 'zod';
import validate from '../middlewares/validate.js';
import * as bags from '../services/bags.service.js';
import { id, isoDate } from '../utils/schemas.js';

const GROUPS = ['O Pos', 'O Nég', 'A Pos', 'A Nég', 'B Pos', 'B Nég', 'AB Pos', 'AB Nég'];
const SERVICES = ['Périmé', 'Clinique', 'EH', 'Urgences Médico-Chir', 'Médecine Infantile'];

// Other fields sent by the frontend (expiry, status, birth date…) are ignored:
// the server derives them itself.
const createBody = z.object({
  numero: z.string().regex(/^\d+\/\d{4}$/, 'format attendu : numéro/année').optional(),
  datePrelevement: isoDate,
  groupage: z.enum(GROUPS).optional(),
  site: z.enum(['Fixe', 'Mobile']),
  type: z.enum(['Rég', 'Occ']),
  donorId: id,
});

const issueBody = z.object({ dateSortie: isoDate, service: z.enum(SERVICES) });

const router = Router();

router.get('/', (_req, res) => res.json(bags.getAllBags()));
router.post('/', validate({ body: createBody }), (req, res) =>
  res.status(201).json(bags.createBag(req.validated.body)));
router.patch('/:id/issue', validate({ params: z.object({ id }), body: issueBody }), (req, res) =>
  res.json(bags.issueBag(req.validated.params.id, req.validated.body)));

export default router;
