import { PrismaClient, Priority, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const devops = await prisma.department.upsert({
    where: { name: 'DevOps' },
    update: {},
    create: {
      name: 'DevOps',
      description: 'Equipe responsável por CI/CD, infraestrutura, containers e observabilidade.',
    },
  });

  const suporte = await prisma.department.upsert({
    where: { name: 'Suporte Interno' },
    update: {},
    create: {
      name: 'Suporte Interno',
      description: 'Atendimento geral aos usuários internos.',
    },
  });

  const categoryNames = [
    'Acesso',
    'Infraestrutura',
    'Rede',
    'VPN',
    'Banco de Dados',
    'CI/CD',
    'Deploy',
    'Monitoramento',
    'Backup',
    'Cloud',
    'Kubernetes',
    'Docker',
    'Sistema Interno',
    'Incidente',
    'Solicitação de Melhoria',
  ];

  for (const name of categoryNames) {
    await prisma.category.upsert({
      where: { name_departmentId: { name, departmentId: devops.id } },
      update: {},
      create: { name, departmentId: devops.id },
    });
  }

  const passwordHash = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@deskops.local' },
    update: {},
    create: {
      name: 'Administrador DeskOps',
      email: 'admin@deskops.local',
      passwordHash,
      role: Role.ADMIN,
      departmentId: devops.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'tecnico@deskops.local' },
    update: {},
    create: {
      name: 'Técnico DevOps',
      email: 'tecnico@deskops.local',
      passwordHash,
      role: Role.TECHNICIAN,
      departmentId: devops.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'usuario@deskops.local' },
    update: {},
    create: {
      name: 'Usuário Solicitante',
      email: 'usuario@deskops.local',
      passwordHash,
      role: Role.REQUESTER,
      departmentId: suporte.id,
    },
  });

  const slaRules = [
    { priority: Priority.LOW, responseTimeMinutes: 1440, resolutionTimeMinutes: 4320 },
    { priority: Priority.MEDIUM, responseTimeMinutes: 480, resolutionTimeMinutes: 2880 },
    { priority: Priority.HIGH, responseTimeMinutes: 240, resolutionTimeMinutes: 1440 },
    { priority: Priority.CRITICAL, responseTimeMinutes: 60, resolutionTimeMinutes: 240 },
  ];

  for (const rule of slaRules) {
    await prisma.slaRule.upsert({
      where: { priority: rule.priority },
      update: rule,
      create: rule,
    });
  }

  console.log('Seed executado com sucesso.');
  console.log('Login: admin@deskops.local / admin123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
