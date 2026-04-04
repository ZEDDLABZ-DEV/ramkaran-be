import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL ?? 'superadmin@ramkaran.local';
const SUPER_ADMIN_PHONE = process.env.SUPER_ADMIN_PHONE ?? '+919999000001';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD ?? 'SuperAdmin@123';

async function main() {
  await prisma.permission.createMany({
    data: [
      { name: 'view_users' },
      { name: 'create_users' },
      { name: 'delete_users' },
      { name: 'view_projects' },
      { name: 'create_projects' },
      { name: 'update_projects' },
      { name: 'view_teams' },
      { name: 'create_teams' },
      { name: 'create_tasks' },
      { name: 'view_tasks' },
      { name: 'manage_roles' },
      { name: 'view_material_requests' },
      { name: 'create_material_requests' },
      { name: 'update_material_requests' },
      { name: 'delete_material_requests' },
      { name: 'view_boqs' },
      { name: 'create_boqs' },
      { name: 'update_boqs' },
      { name: 'delete_boqs' },
      { name: 'view_project_files' },
      { name: 'create_project_files' },
      { name: 'update_project_files' },
      { name: 'delete_project_files' },
      { name: 'manage_budget' },
    ],
    skipDuplicates: true,
  });

  const allPerms = await prisma.permission.findMany();

  async function assignAllPermissionsToRole(roleName: string) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      create: { name: roleName },
      update: {},
    });
    await prisma.rolePermission.createMany({
      data: allPerms.map((p) => ({ roleId: role.id, permissionId: p.id })),
      skipDuplicates: true,
    });
    return role;
  }

  await assignAllPermissionsToRole('super_admin');
  await assignAllPermissionsToRole('admin');

  await prisma.role.createMany({
    data: [{ name: 'user' }, { name: 'manager' }, { name: 'team_lead' }],
    skipDuplicates: true,
  });

  const superAdminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'super_admin' },
  });

  const existingSuperAdminUser = await prisma.user.findUnique({
    where: { email: SUPER_ADMIN_EMAIL },
  });

  if (!existingSuperAdminUser) {
    const hashedPassword = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 10);
    const user = await prisma.user.create({
      data: {
        email: SUPER_ADMIN_EMAIL,
        name: 'Super Admin',
        phone: SUPER_ADMIN_PHONE,
        gender: 'male',
        roleId: superAdminRole.id,
      },
    });
    await prisma.auth.create({
      data: {
        userId: user.id,
        login: SUPER_ADMIN_EMAIL,
        password: hashedPassword,
      },
    });
    console.log('✅ Super admin user created:', SUPER_ADMIN_EMAIL);
    console.log('   Login with this email and SUPER_ADMIN_PASSWORD (default: SuperAdmin@123)');
  } else {
    console.log('⏭ Super admin user already exists:', SUPER_ADMIN_EMAIL);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
