import { uat } from '../src/lib/uat';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

// Migrations run over the session pooler / direct address when one is given: schema changes want a
// connection of their own rather than the transaction pooler the app uses.
const url = process.env.DATABASE_DIRECT_URL || process.env.DATABASE_URL;

async function main() {
  if (!url) throw new Error('Set DATABASE_URL (and ideally DATABASE_DIRECT_URL) before migrating. See .env.example.');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const client = postgres(url, { max: 1, prepare: false, ssl: local ? false : 'require', onnotice: () => undefined });
  if (uat) {
    // Keep UAT foreign keys and migration history separate from other previews.
    const migrations = readMigrationFiles({ migrationsFolder: './drizzle' });
    await client.begin(async tx => {
      await tx.unsafe('select pg_advisory_xact_lock(725512)');
      await tx.unsafe('create schema if not exists rally_uat');
      await tx.unsafe('set local search_path to rally_uat');
      await tx.unsafe('create table if not exists uat_migrations (id bigint primary key, hash text not null)');
      for (const m of migrations) {
        const [prior] = await tx`select hash from uat_migrations where id = ${m.folderMillis}`;
        if (prior) {
          if (prior.hash !== m.hash) throw new Error('UAT migration history mismatch');
          continue;
        }
        for (const sql of m.sql) {
          if (sql.trim()) await tx.unsafe(sql.replaceAll('"public".', '"rally_uat".'));
        }
        await tx`insert into uat_migrations values (${m.folderMillis}, ${m.hash})`;
      }
    });
  } else {
    await migrate(drizzle(client), { migrationsFolder: './drizzle' });
  }
  await client.end();
  console.log('Database is up to date.');
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
