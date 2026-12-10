import postgres from "postgres";

// Supabase Postgres, from the server only (SUPABASE_DB_URL). The tables are in supabase/schema.sql.
type Sql = ReturnType<typeof postgres>;
type Value = string | number | boolean | null;

const store = globalThis as unknown as { pg?: Sql };

function connect(): Sql {
  if (store.pg) return store.pg;
  const url = process.env.SUPABASE_DB_URL;
  if (!url) throw new Error("Set SUPABASE_DB_URL in .env.");
  return (store.pg = postgres(url, {
    ssl: "require",
    max: 5,
    idle_timeout: 30,
    // Works through Supabase's transaction pooler (port 6543) as well as a direct connection.
    prepare: false,
    // Times and counts are BIGINT; they all fit in a JavaScript number.
    types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: number) => String(x) } },
    onnotice: () => {},
  }));
}

// Queries keep SQLite's "?" placeholders; they become $1, $2... here.
const numbered = (query: string) => {
  let n = 0;
  return query.replace(/\?/g, () => `$${++n}`);
};

// Through Supabase's transaction pooler, postgres.js can now and then learn the wrong parameter types for a query
// and keep them for the whole pool ("serializers[i] is not a function"). Starting a fresh pool clears that.
const staleTypes = (e: unknown) => e instanceof TypeError && /serializers/.test(e.message);
function resetPool() {
  const old = store.pg;
  store.pg = undefined;
  void old?.end({ timeout: 5 }).catch(() => {});
}

const make = (sql: Sql | postgres.TransactionSql, pooled = false) => {
  const exec = async (query: string, args: Value[]) => {
    try {
      return await sql.unsafe(numbered(query), args as never[]);
    } catch (e) {
      // Inside a transaction the query cannot be repeated on its own; there the error is passed on.
      if (!pooled || !staleTypes(e)) throw e;
      resetPool();
      return connect().unsafe(numbered(query), args as never[]);
    }
  };
  // Rows are plain objects, so React can pass them to client components.
  const all = async <T>(query: string, ...args: Value[]) => [...(await exec(query, args))].map((r) => ({ ...r })) as T[];
  return {
    all,
    get: async <T>(query: string, ...args: Value[]) => (await all<T>(query, ...args))[0] as T | undefined,
    // `changes` is how many rows were written; add RETURNING id to read the new id from `rows`.
    run: async (query: string, ...args: Value[]) => {
      const result = await exec(query, args);
      return { changes: result.count, rows: [...result] as Record<string, unknown>[] };
    },
  };
};

const root = () => make(connect(), true);
export const all = <T>(query: string, ...args: Value[]) => root().all<T>(query, ...args);
export const get = <T>(query: string, ...args: Value[]) => root().get<T>(query, ...args);
export const run = (query: string, ...args: Value[]) => root().run(query, ...args);

// Runs `work` in one transaction: all of it is saved, or none of it.
export const transaction = <T>(work: (db: ReturnType<typeof make>) => Promise<T>) =>
  connect().begin((tx) => work(make(tx))) as Promise<T>;

export const closeDb = async () => {
  await store.pg?.end();
  store.pg = undefined;
};
