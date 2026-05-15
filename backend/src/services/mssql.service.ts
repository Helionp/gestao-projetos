import sql from 'mssql';
import { decrypt } from './crypto.service';

interface ConnectionConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export async function executeQuery(config: ConnectionConfig, query: string): Promise<unknown[]> {
  const pool = await sql.connect({
    server: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: decrypt(config.password),
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    connectionTimeout: 15000,
    requestTimeout: 30000,
  });

  try {
    const result = await pool.request().query(query);
    return result.recordset;
  } finally {
    await pool.close();
  }
}

export async function testConnection(config: ConnectionConfig): Promise<void> {
  const pool = await sql.connect({
    server: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    connectionTimeout: 10000,
  });
  await pool.close();
}
