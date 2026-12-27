import { Router } from 'express';
import { z } from 'zod';
import validate from '../middlewares/validate.js';
import * as c from '../controllers/donations.controller.js';
import { id, isoDate } from '../utils/schemas.js';

// Accepts a date or a full ISO datetime.
const body = z.object({
  donor_id: id,
  donation_date: z.union([isoDate, z.iso.datetime()]),
});

const router = Router();

router.get('/', c.getAll);
router.get('/:id', validate({ params: z.object({ id }) }), c.getOne);
router.post('/', validate({ body }), c.create);

export default router;
