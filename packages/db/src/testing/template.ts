/** Names shared by the test database setup and the tests that use it. */
export const TEMPLATE_DATABASE = 'zensuite_template';

declare module 'vitest' {
  interface ProvidedContext {
    postgresUrl: string;
  }
}
