import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: 'admin@gestao.com' } });
  if (existing) {
    console.log('Usuário admin já existe.');
    return;
  }

  const hash = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: {
      name: 'Administrador',
      email: 'admin@gestao.com',
      password: hash,
      role: 'admin',
    },
  });

  console.log('Usuário admin criado:');
  console.log('  Email: admin@gestao.com');
  console.log('  Senha: admin123');
  console.log('  >> Altere a senha após o primeiro login!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
