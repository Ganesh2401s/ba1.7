import { seed, reset } from 'drizzle-seed';
import { db } from './drizzle';
import * as authSchema from '@/database/schema/auth-schema';
import * as appSchema from '@/database/schema/app-schema';

const databaseSeed = async () => {
  const LOGIN_METHODS = ['google', 'github', 'apple', 'email'];
  const ROLE = ['user', 'super-admin', 'sub-admin', 'owner'];
  const BAN_REASON = [
    'Spam or phishing',
    'Harassment or hate speech',
    'Impersonation',
    'Multiple account abuse',
    'Payment or billing fraud',
    'Inappropriate or explicit content',
    'Copyright infringement',
    'Security breach or compromised account',
    'Violation of community guidelines',
    'Underage user',
    'Suspicious activity',
    'Self-harm or suicide encouragement',
  ];

  const TODOS_TITLE = [
    'Finish onboarding checklist',
    'Review project roadmap',
    'Prepare sprint demo',
    'Update user profile',
    'Clean up bug backlog',
    'Write release notes',
  ];

  const TODO_DESC = [
    'Complete the remaining onboarding tasks for the new team members.',
    'Go through the project roadmap and mark upcoming milestones.',
    'Gather screenshots and notes for the sprint demo presentation.',
    'Refresh the profile details and preferences for all active users.',
    'Close out the leftover bug reports and prioritize the urgent fixes.',
    'Draft a short summary of changes included in the next release.',
  ];

  const schema = {
    ...appSchema,
    ...authSchema
  }

  await reset(db, schema);

  await seed(db, schema, { count: 10, seed: 240100 }).refine((f) => ({
    users: {
      columns: {
        id: f.uuid(),
        banned: f.weightedRandom([
          { weight: 0.7, value: f.valuesFromArray({ values: [false] }) },
          { weight: 0.3, value: f.valuesFromArray({ values: [true] }) },
        ]),
        name: f.fullName(),
        email: f.email(),
        createdAt: f.timestamp(),
        lastLoginMethod: f.valuesFromArray({
          values: LOGIN_METHODS,
          isUnique: false,
        }),
        role: f.weightedRandom([
          { weight: 0.8, value: f.valuesFromArray({ values: ['user'] }) },
          { weight: 0.1, value: f.valuesFromArray({ values: ['admin'] }) },
          { weight: 0.1, value: f.valuesFromArray({ values: ['super-admin'] }) },
        ]),
        banReason: f.default({ defaultValue: null }),
        image: f.default({ defaultValue: null }),
      },
      with: {
        usersTodos: 10
      }

    },
    usersTodos: {
      columns: {
        todosTitle: f.valuesFromArray({ values: TODOS_TITLE }),
        todosDesc: f.valuesFromArray({ values: TODO_DESC }),
      }
    }
  }));
  console.log('🌱 Database Seeded!');
};

databaseSeed();
