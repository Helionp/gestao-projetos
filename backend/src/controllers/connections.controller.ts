import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';
import { encrypt } from '../services/crypto.service';
import { testConnection } from '../services/mssql.service';

const prisma = new PrismaClient();

export async function list(_req: AuthRequest, res: Response): Promise<void> {
  const connections = await prisma.dbConnection.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      host: true,
      port: true,
      database: true,
      username: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  res.json(connections);
}

export async function getById(req: AuthRequest, res: Response): Promise<void> {
  const conn = await prisma.dbConnection.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      name: true,
      host: true,
      port: true,
      database: true,
      username: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!conn) {
    res.status(404).json({ error: 'Conexão não encontrada' });
    return;
  }
  res.json(conn);
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  const { name, host, port, database, username, password } = req.body;

  if (!name || !host || !database || !username || !password) {
    res.status(400).json({ error: 'Campos obrigatórios: name, host, database, username, password' });
    return;
  }

  const conn = await prisma.dbConnection.create({
    data: {
      name,
      host,
      port: port || 1433,
      database,
      username,
      password: encrypt(password),
    },
  });

  res.status(201).json({ ...conn, password: undefined });
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  const { name, host, port, database, username, password } = req.body;

  const existing = await prisma.dbConnection.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Conexão não encontrada' });
    return;
  }

  const conn = await prisma.dbConnection.update({
    where: { id: req.params.id },
    data: {
      name: name ?? existing.name,
      host: host ?? existing.host,
      port: port ?? existing.port,
      database: database ?? existing.database,
      username: username ?? existing.username,
      password: password ? encrypt(password) : existing.password,
    },
  });

  res.json({ ...conn, password: undefined });
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  const existing = await prisma.dbConnection.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Conexão não encontrada' });
    return;
  }

  await prisma.dbConnection.delete({ where: { id: req.params.id } });
  res.status(204).send();
}

export async function testConn(req: AuthRequest, res: Response): Promise<void> {
  const { host, port, database, username, password } = req.body;

  if (!host || !database || !username || !password) {
    res.status(400).json({ error: 'Campos obrigatórios: host, database, username, password' });
    return;
  }

  try {
    await testConnection({ host, port: port || 1433, database, username, password });
    res.json({ success: true, message: 'Conexão realizada com sucesso' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(400).json({ success: false, message: `Falha na conexão: ${message}` });
  }
}
