import { createUserAccount, getUsersForActor, updateUserAccount } from '../services/user.service.js';

export function listUsersHandler(req, res) {
  const users = getUsersForActor(req.db, req.user, req.query);
  res.status(200).json({ data: users });
}

export async function createUserHandler(req, res) {
  const created = await createUserAccount(req.db, req.body);
  res.status(201).json({ data: created });
}

export function updateUserHandler(req, res) {
  const updated = updateUserAccount(req.db, req.params.id, req.body);
  res.status(200).json({ data: updated });
}
