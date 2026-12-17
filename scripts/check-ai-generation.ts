import { loadEnvConfig } from '@next/env';
import { neon } from '@neondatabase/serverless';
loadEnvConfig(process.cwd());
async function main() {
  console.log(JSON.stringify({ databaseConfigured: Boolean(process.env.DATABASE_URL), aiKeyConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()), aiModelConfigured: Boolean(process.env.OPENAI_MODEL?.trim()) }));
  try {
    const query = neon(process.env.DATABASE_URL!);
    const rows = await query`select to_regclass('public.ai_note_generation')::text as rate_limit_table, to_regclass('public.notes')::text as notes_table`;
    console.log(JSON.stringify(rows));
  } catch (error) {
    console.log(JSON.stringify({ databaseCheckFailed: true, code: (error as { code?: string }).code ?? 'CONNECTION_ERROR' }));
    process.exitCode = 1;
  }
}
main();
