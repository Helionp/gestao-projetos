import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';
import { executeQuery } from '../services/mssql.service';

const prisma = new PrismaClient();

export async function list(_req: AuthRequest, res: Response): Promise<void> {
  const panels = await prisma.panel.findMany({
    orderBy: { name: 'asc' },
    include: { connection: { select: { id: true, name: true } } },
  });
  res.json(panels);
}

export async function getById(req: AuthRequest, res: Response): Promise<void> {
  const panel = await prisma.panel.findUnique({
    where: { id: req.params.id },
    include: { connection: { select: { id: true, name: true } } },
  });
  if (!panel) {
    res.status(404).json({ error: 'Painel não encontrado' });
    return;
  }
  res.json(panel);
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, sqlQuery, chartType, kpiConfig, chartConfig, connectionId } = req.body;

  if (!name || !sqlQuery || !chartType || !connectionId) {
    res.status(400).json({ error: 'Campos obrigatórios: name, sqlQuery, chartType, connectionId' });
    return;
  }

  const panel = await prisma.panel.create({
    data: {
      name,
      description,
      sqlQuery,
      chartType,
      kpiConfig: kpiConfig ? JSON.stringify(kpiConfig) : null,
      chartConfig: chartConfig ? JSON.stringify(chartConfig) : null,
      connectionId,
    },
    include: { connection: { select: { id: true, name: true } } },
  });

  res.status(201).json(panel);
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  const { name, description, sqlQuery, chartType, kpiConfig, chartConfig, connectionId } = req.body;

  const existing = await prisma.panel.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Painel não encontrado' });
    return;
  }

  const panel = await prisma.panel.update({
    where: { id: req.params.id },
    data: {
      name: name ?? existing.name,
      description: description ?? existing.description,
      sqlQuery: sqlQuery ?? existing.sqlQuery,
      chartType: chartType ?? existing.chartType,
      kpiConfig: kpiConfig !== undefined ? JSON.stringify(kpiConfig) : existing.kpiConfig,
      chartConfig: chartConfig !== undefined ? JSON.stringify(chartConfig) : existing.chartConfig,
      connectionId: connectionId ?? existing.connectionId,
    },
    include: { connection: { select: { id: true, name: true } } },
  });

  res.json(panel);
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  const existing = await prisma.panel.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Painel não encontrado' });
    return;
  }

  await prisma.panel.delete({ where: { id: req.params.id } });
  res.status(204).send();
}

export async function executePanel(req: AuthRequest, res: Response): Promise<void> {
  const panel = await prisma.panel.findUnique({
    where: { id: req.params.id },
    include: { connection: true },
  });

  if (!panel) {
    res.status(404).json({ error: 'Painel não encontrado' });
    return;
  }

  try {
    const data = await executeQuery(
      {
        host: panel.connection.host,
        port: panel.connection.port,
        database: panel.connection.database,
        username: panel.connection.username,
        password: panel.connection.password,
      },
      panel.sqlQuery
    );

    res.json({
      panelId: panel.id,
      name: panel.name,
      chartType: panel.chartType,
      kpiConfig: panel.kpiConfig ? JSON.parse(panel.kpiConfig) : null,
      chartConfig: panel.chartConfig ? JSON.parse(panel.chartConfig) : null,
      data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: `Erro ao executar consulta: ${message}` });
  }
}
