import assert from "node:assert/strict";
import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { getTableConfig } from "drizzle-orm/pg-core";
import { getDb } from "../src/db";
import { knowledgeBases, notes } from "../src/db/schema";

type Column = {
  table_name: string;
  column_name: string;
  sql_type: string;
  not_null: boolean;
  default_value: string | null;
};
type Constraint = {
  table_name: string;
  name: string;
  kind: string;
  definition: string;
  validated: boolean;
  delete_action: string;
  referenced_table: string | null;
  source_columns: string[];
  target_columns: string[] | null;
};
type Index = { table_name: string; name: string; definition: string; valid: boolean };

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  const db = getDb();
  const columns = (await db.execute<Column>(sql`
    select c.relname as table_name, a.attname as column_name,
      format_type(a.atttypid, a.atttypmod) as sql_type, a.attnotnull as not_null,
      pg_get_expr(d.adbin, d.adrelid) as default_value
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relkind = 'r'
      and c.relname in ('knowledge_bases', 'notes') order by c.relname, a.attnum
  `)).rows;
  const constraints = (await db.execute<Constraint>(sql`
    select c.relname as table_name, k.conname as name, k.contype::text as kind,
      pg_get_constraintdef(k.oid) as definition, k.convalidated as validated,
      k.confdeltype::text as delete_action, r.relname as referenced_table,
      to_json(array(select a.attname from unnest(k.conkey) with ordinality x(num, pos)
        join pg_attribute a on a.attrelid = k.conrelid and a.attnum = x.num order by x.pos)) as source_columns,
      case when k.contype = 'f' then to_json(array(select a.attname from unnest(k.confkey) with ordinality x(num, pos)
        join pg_attribute a on a.attrelid = k.confrelid and a.attnum = x.num order by x.pos)) end as target_columns
    from pg_constraint k join pg_class c on c.oid = k.conrelid
    join pg_namespace n on n.oid = c.relnamespace left join pg_class r on r.oid = k.confrelid
    where n.nspname = 'public' and c.relname in ('knowledge_bases', 'notes') order by c.relname, k.conname
  `)).rows;
  const indexes = (await db.execute<Index>(sql`
    select c.relname as table_name, i.relname as name, pg_get_indexdef(i.oid) as definition, x.indisvalid as valid
    from pg_index x join pg_class c on c.oid = x.indrelid join pg_class i on i.oid = x.indexrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('knowledge_bases', 'notes') order by c.relname, i.relname
  `)).rows;
  const migrations = (await db.execute<{ hash: string; created_at: string }>(sql`
    select hash, created_at from drizzle.__drizzle_migrations order by created_at
  `)).rows;

  // Report catalog definitions, never credentials or application records.
  console.log(JSON.stringify({ columns, constraints, indexes, migrations }, null, 2));

  for (const table of [knowledgeBases, notes]) {
    const expected = getTableConfig(table);
    const actual = columns.filter(column => column.table_name === expected.name);
    assert.equal(actual.length, expected.columns.length, `${expected.name}: column count`);
    for (const column of expected.columns) {
      const found = actual.find(item => item.column_name === column.name);
      assert.ok(found, `${expected.name}.${column.name}: missing column`);
      assert.equal(found.sql_type.replace("character varying", "varchar"), column.getSQLType(), `${expected.name}.${column.name}: type`);
      assert.equal(found.not_null, column.notNull, `${expected.name}.${column.name}: nullability`);
      const defaultValue = column.name === "id" ? "gen_random_uuid()" : ["created_at", "updated_at"].includes(column.name) ? "now()" : null;
      assert.equal(found.default_value, defaultValue, `${expected.name}.${column.name}: default`);
    }
    const primary = constraints.find(item => item.table_name === expected.name && item.kind === "p");
    assert.deepEqual(primary?.source_columns, ["id"], `${expected.name}: UUID primary key`);
    for (const check of expected.checks) {
      const found = constraints.find(item => item.table_name === expected.name && item.name === check.name);
      assert.ok(found?.kind === "c" && found.validated, `${check.name}: validated check`);
      const column = check.name.replace(`${expected.name}_`, "").replace("_not_blank", "");
      const expression = found.definition.replace(/[()"]/g, "").replaceAll("::text", "");
      assert.ok(expression.includes(`${column} ~ '[^[:space:]]'`), `${check.name}: nonblank expression`);
    }
    const parentColumn = expected.name === "knowledge_bases" ? "user_id" : "knowledge_base_id";
    const index = indexes.find(item => item.name === `${expected.name}_${parentColumn}_created_at_idx`);
    assert.ok(index?.valid && index.definition.includes(`USING btree (${parentColumn}, created_at DESC NULLS LAST)`), `${expected.name}: parent/creation-time index`);
  }
  const foreign = constraints.filter(item => item.kind === "f");
  assert.equal(foreign.length, 1, "Expected one foreign key");
  assert.equal(foreign[0].table_name, "notes");
  assert.equal(foreign[0].referenced_table, "knowledge_bases");
  assert.deepEqual(foreign[0].source_columns, ["knowledge_base_id"]);
  assert.deepEqual(foreign[0].target_columns, ["id"]);
  assert.equal(foreign[0].delete_action, "c", "Foreign key must cascade on delete");
  assert.equal(foreign[0].validated, true);
  const localMigrations = readMigrationFiles({ migrationsFolder: "./drizzle" });
  assert.deepEqual(migrations.map(item => item.hash), localMigrations.map(item => item.hash), "Applied migration hashes must match the project files");
  assert.deepEqual(migrations.map(item => Number(item.created_at)), localMigrations.map(item => item.folderMillis), "Applied migration timestamps must match the journal");
  console.log("PASS: Live schema and migration ledger match the application. Inspection was read-only.");
}

main().catch((error: unknown) => {
  // Assertion messages are ours; database errors may contain connection details.
  console.error(error instanceof assert.AssertionError ? `Schema mismatch: ${error.message}` : "Schema inspection failed. Database error details suppressed to protect credentials.");
  process.exitCode = 1;
});
