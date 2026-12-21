// Explicit opt-in on the dedicated Vercel preview only.
export const uat = process.env.VERCEL_ENV === 'preview' &&
  process.env.VERCEL_GIT_COMMIT_REF === 'uat' && process.env.RALLY_UAT === '1';

export const personas = [
  { label: 'Billing test', name: 'Jamie Park', phone: '+12025550103', email: 'jamie@example.com' },
  { label: 'Customer', name: 'Alex Rivera', phone: '+12025550101', email: 'alex@example.com' },
  { label: 'Member', name: 'Sam Lee', phone: '+12025550102', email: 'sam@example.com' },
  { label: 'Crew', name: 'Rally Crew', phone: '+12025550100', email: 'crew@example.com' },
] as const;
