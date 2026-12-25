/** Realistic sample people for local development. Safe to run more than once. */
import { eq } from 'drizzle-orm';
import type { ElevatedRole } from '@zensuite/contracts';
import type { Database } from './client.ts';
import { userRoles, users } from './schema/index.ts';

type SamplePerson = {
  fullName: string;
  jobTitle: string;
  roles?: ElevatedRole[];
  manager?: string;
};

const SAMPLE_EMAIL_DOMAIN = 'zentech.example';

/** Managers are listed before the people who report to them. */
export const samplePeople: SamplePerson[] = [
  { fullName: 'Arta Hoxha', jobTitle: 'Chief Executive Officer', roles: ['admin', 'manager'] },
  {
    fullName: 'Ilir Krasniqi',
    jobTitle: 'IT Administrator',
    roles: ['admin'],
    manager: 'Arta Hoxha',
  },
  {
    fullName: 'Elira Dervishi',
    jobTitle: 'Head of People',
    roles: ['hr', 'manager'],
    manager: 'Arta Hoxha',
  },
  {
    fullName: 'Besnik Shehu',
    jobTitle: 'Engineering Manager',
    roles: ['manager'],
    manager: 'Arta Hoxha',
  },
  { fullName: 'Mira Leka', jobTitle: 'Product Manager', roles: ['manager'], manager: 'Arta Hoxha' },
  { fullName: 'Teuta Gashi', jobTitle: 'HR Specialist', roles: ['hr'], manager: 'Elira Dervishi' },
  { fullName: 'Dritan Basha', jobTitle: 'Senior Backend Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Ana Prifti', jobTitle: 'Senior Frontend Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Luan Meta', jobTitle: 'Backend Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Sara Kola', jobTitle: 'Frontend Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Gent Bajrami', jobTitle: 'DevOps Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Vesa Morina', jobTitle: 'QA Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Çlirim Duka', jobTitle: 'Mobile Engineer', manager: 'Besnik Shehu' },
  { fullName: 'Nora Zeka', jobTitle: 'Product Designer', manager: 'Mira Leka' },
  { fullName: 'Ermal Toska', jobTitle: 'Business Analyst', manager: 'Mira Leka' },
  { fullName: 'Jonida Marku', jobTitle: 'UX Researcher', manager: 'Mira Leka' },
  {
    fullName: 'Alexandros Papadimitriou-Konstantinidis',
    jobTitle: 'Customer Success and Implementation Consultant',
    manager: 'Mira Leka',
  },
  { fullName: 'Fatos Lika', jobTitle: 'Support Engineer', manager: 'Mira Leka' },
];

export function sampleEmail(fullName: string) {
  const localPart = fullName
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll(' ', '.');
  return `${localPart}@${SAMPLE_EMAIL_DOMAIN}`;
}

async function findIdByEmail(database: Database, email: string) {
  const [user] = await database.select({ id: users.id }).from(users).where(eq(users.email, email));
  return user?.id;
}

/** Returns how many people were added. Existing accounts are left untouched. */
export async function seedDatabase(database: Database) {
  return database.transaction(async (transaction) => {
    let created = 0;
    for (const person of samplePeople) {
      const managerId = person.manager
        ? await findIdByEmail(transaction, sampleEmail(person.manager))
        : undefined;
      const [user] = await transaction
        .insert(users)
        .values({
          email: sampleEmail(person.fullName),
          fullName: person.fullName,
          jobTitle: person.jobTitle,
          managerId: managerId ?? null,
        })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });
      if (!user) continue;

      created += 1;
      if (person.roles) {
        await transaction
          .insert(userRoles)
          .values(person.roles.map((role) => ({ userId: user.id, role })));
      }
    }
    return created;
  });
}
