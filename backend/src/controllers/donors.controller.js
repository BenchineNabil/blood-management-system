import * as donors from '../services/donors.service.js';

export const getAll = (_req, res) => res.json(donors.getAllDonors());
export const getOne = (req, res) => res.json(donors.getDonor(req.validated.params.donorNumber));
export const create = (req, res) => res.status(201).json(donors.createDonor(req.validated.body));
export const update = (req, res) =>
  res.json(donors.updateDonor(req.validated.params.donorNumber, req.validated.body));
export const getDonations = (req, res) =>
  res.json(donors.getDonorDonations(req.validated.params.donorNumber));
