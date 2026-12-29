import * as donations from '../services/donations.service.js';

export const getAll = (_req, res) => res.json(donations.getAllDonations());
export const getOne = (req, res) => res.json(donations.getDonation(req.validated.params.id));
export const create = (req, res) => res.status(201).json(donations.createDonation(req.validated.body));
