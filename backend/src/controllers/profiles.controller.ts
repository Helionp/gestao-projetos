import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';

const prisma = new PrismaClient();

export async function list(_req: AuthRequest, res: Response): Promise<void> {
  const profiles = await prisma.profile.findMany({
    orderBy: { name: 'asc' },
    include: {
      panels: {
        include: { panel: { select: { id: true, name: true, chartType: true } } },
        orderBy: { displayOrder: 'asc' },
      },
      _count: { select: { users: true } },
    },
  });
  res.json(profiles);
}

export async function getById(req: AuthRequest, res: Response): Promise<void> {
  const profile = await prisma.profile.findUnique({
    where: { id: req.params.id },
    include: {
      panels: {
        include: { panel: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });
  if (!profile) {
    res.status(404).json({ error: 'Perfil não encontrado' });
    return;
  }
  res.json(profile);
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, panelIds } = req.body;

  if (!name) {
    res.status(400).json({ error: 'Nome do perfil é obrigatório' });
    return;
  }

  const profile = await prisma.profile.create({
    data: {
      name,
      description,
      panels: {
        create: (panelIds as string[] || []).map((panelId: string, index: number) => ({
          panelId,
          displayOrder: index,
        })),
      },
    },
    include: {
      panels: {
        include: { panel: { select: { id: true, name: true, chartType: true } } },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });

  res.status(201).json(profile);
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, panelIds } = req.body;

  const existing = await prisma.profile.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Perfil não encontrado' });
    return;
  }

  await prisma.$transaction(async (tx) => {
    if (panelIds !== undefined) {
      await tx.profilePanel.deleteMany({ where: { profileId: req.params.id } });
      if (panelIds.length > 0) {
        await tx.profilePanel.createMany({
          data: (panelIds as string[]).map((panelId: string, index: number) => ({
            profileId: req.params.id,
            panelId,
            displayOrder: index,
          })),
        });
      }
    }

    return tx.profile.update({
      where: { id: req.params.id },
      data: {
        name: name ?? existing.name,
        description: description ?? existing.description,
      },
    });
  });

  const updated = await prisma.profile.findUnique({
    where: { id: req.params.id },
    include: {
      panels: {
        include: { panel: { select: { id: true, name: true, chartType: true } } },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });

  res.json(updated);
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  const existing = await prisma.profile.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Perfil não encontrado' });
    return;
  }

  await prisma.profile.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
