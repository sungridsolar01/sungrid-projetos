import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function openDatabase(path) {
  const sqlite = new DatabaseSync(path);
  sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000');
  for (const migration of ['0001_inicial', '0002_anexos']) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${migration}.sql`, import.meta.url), 'utf8'));
  }
  return {
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {
        bind(...values) {
          const args = values.map(value => value instanceof ArrayBuffer ? new Uint8Array(value) : value);
          return {
            first: () => statement.get(...args),
            all: () => ({ results: statement.all(...args) }),
            run: () => statement.run(...args)
          };
        }
      };
    },
    close: () => sqlite.close()
  };
}
