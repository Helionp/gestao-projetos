import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';

const prisma = new PrismaClient();

export async function list(_req: AuthRequest, res: Response): Promise<void> {
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      profileId: true,
      profile: { select: { id: true, name: true } },
      createdAt: true,
      updatedAt: true,
    },
  });
  res.json(users);
}

export async function getById(req: AuthRequest, res: Response): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      profileId: true,
      profile: { select: { id: true, name: true } },
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!user) {
    res.status(404).json({ error: 'Usuário não encontrado' });
    return;
  }
  res.json(user);
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  const { name, email, password, role, profileId } = req.body;

  if (!name || !email || !password || !role) {
    res.status(400).json({ error: 'Campos obrigatórios: name, email, password, role' });
    return;
  }

  if (!['admin', 'viewer'].includes(role)) {
    res.status(400).json({ error: 'Role deve ser "admin" ou "viewer"' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: 'Senha deve ter ao menos 6 caracteres' });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'Email já cadastrado' });
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, password: hash, role, profileId: profileId || null },
    select: {
      id: true, name: true, email: true, role: true, active: true,
      profileId: true, profile: { select: { id: true, name: true } },
      createdAt: true, updatedAt: true,
    },
  });

  res.status(201).json(user);
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  const { name, email, role, active, profileId } = req.body;

  const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Usuário não encontrado' });
    return;
  }

  if (role && !['admin', 'viewer'].includes(role)) {
    res.status(400).json({ error: 'Role deve ser "admin" ou "viewer"' });
    return;
  }

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: {
      name: name ?? existing.name,
      email: email ?? existing.email,
      role: role ?? existing.role,
      active: active !== undefined ? active : existing.active,
      profileId: profileId !== undefined ? (profileId || null) : existing.profileId,
    },
    select: {
      id: true, name: true, email: true, role: true, active: true,
      profileId: true, profile: { select: { id: true, name: true } },
      createdAt: true, updatedAt: true,
    },
  });

  res.json(user);
}

export async function adminChangePassword(req: AuthRequest, res: Response): Promise<void> {
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    res.status(400).json({ error: 'Nova senha deve ter ao menos 6 caracteres' });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Usuário não encontrado' });
    return;
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: req.params.id }, data: { password: hash } });

  res.json({ message: 'Senha alterada com sucesso' });
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Usuário não encontrado' });
    return;
  }

  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
