import postgres from "postgres";

// Supabase Postgres, from the server only (SUPABASE_DB_URL). The tables are in supabase/schema.sql.
type Sql = ReturnType<typeof postgres>;
type Value = string | number | boolean | null;

const store = globalThis as unknown as { pg?: Sql; pgTx?: Sql };

const open = (options: object): Sql => {
  const url = process.env.SUPABASE_DB_URL;
  if (!url) throw new Error("Set SUPABASE_DB_URL in .env.");
  return postgres(url, {
    ssl: "require",
    idle_timeout: 30,
    // Works through Supabase's transaction pooler (port 6543) as well as a direct connection.
    prepare: false,
    // Times and counts are BIGINT; they all fit in a JavaScript number.
    types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: number) => String(x) } },
    onnotice: () => {},
    ...options,
  });
};

// Single queries. One at a time per connection: postgres.js otherwise queues several on one connection, and
// through Supabase's pooler a no-parameter query queued behind others can hang until the timeout.
// (max_pipeline is a real option, missing from the package's types.)
const connect = () => (store.pg ??= open({ max: 5, max_pipeline: 0 }));
// Transactions have their own connections: with max_pipeline 0, postgres.js never reserves a connection for
// sql.begin and every transaction fails with UNSAFE_TRANSACTION. begin() keeps a connection to itself anyway.
const connectTx = () => (store.pgTx ??= open({ max: 2 }));

// Queries keep SQLite's "?" placeholders; they become $1, $2... here.
const numbered = (query: string) => {
  let n = 0;
  // A ? inside quotes ('...' or "...") is text, not a placeholder, so quoted parts are left alone.
  return query.replace(/'(?:[^']|'')*'|"[^"]*"|\?/g, (m) => (m === "?" ? `$${++n}` : m));
};

// Through Supabase's transaction pooler, postgres.js can now and then learn the wrong parameter types for a query
// and keep them for the whole pool ("serializers[i] is not a function"). Starting a fresh pool clears that.
const staleTypes = (e: unknown) => e instanceof TypeError && /serializers/.test(e.message);
function resetPool() {
  const old = store.pg;
  store.pg = undefined;
  void old?.end({ timeout: 5 }).catch(() => {});
}

// A query that gets no answer in this time is given up, and the pool replaced: a stuck connection
// must not hold up every later request while the pool waits for it.
const QUERY_TIMEOUT = 30_000;

function withTimeout<T>(work: Promise<T>, query: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      resetPool();
      reject(new Error(`The database did not answer within ${QUERY_TIMEOUT / 1000} seconds: ${query.replace(/\s+/g, " ").slice(0, 90)}`));
    }, QUERY_TIMEOUT);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

const make = (sql: Sql | postgres.TransactionSql, pooled = false) => {
  const exec = async (query: string, args: Value[]) => {
    try {
      const work = sql.unsafe(numbered(query), args as never[]);
      return await (pooled ? withTimeout(work, query) : work);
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
  connectTx().begin((tx) => work(make(tx))) as Promise<T>;

export const closeDb = async () => {
  await Promise.all([store.pg?.end(), store.pgTx?.end()]);
  store.pg = store.pgTx = undefined;
};
