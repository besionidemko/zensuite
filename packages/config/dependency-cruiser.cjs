/**
 * Import rules between packages: dependencies point from apps to core
 * to contracts, and nothing imports in a circle.
 */

/** Which workspace packages each package may import. */
const allowedPackages = {
  'packages/contracts': [],
  'packages/config': [],
  'packages/ui': [],
  'packages/db': ['packages/contracts'],
  'packages/integrations': ['packages/contracts'],
  'packages/core': ['packages/contracts', 'packages/db'],
  'apps/web': ['packages/contracts', 'packages/ui'],
  'apps/api': ['packages/contracts', 'packages/db', 'packages/core', 'packages/integrations'],
  'apps/worker': ['packages/contracts', 'packages/db', 'packages/core', 'packages/integrations'],
  // Of the integrations only the storage that tests start.
  e2e: ['packages/contracts', 'packages/db', 'packages/integrations/src/storage/testing'],
};

const frameworks = [
  'fastify',
  '@fastify',
  'react',
  'react-dom',
  '@tanstack',
  'bullmq',
  'ioredis',
  'openid-client',
];

const boundaryRules = Object.entries(allowedPackages).map(([name, allowed]) => ({
  name: `boundary-${name.replace('/', '-')}`,
  comment: `${name} may import only: ${allowed.join(', ') || 'no other workspace package'}`,
  severity: 'error',
  // Build settings are not part of the program and share packages/config.
  from: { path: `^${name}/`, pathNot: '/tsup\\.config\\.ts$' },
  to: {
    path: '^(apps|packages|e2e)/',
    pathNot: [name, ...allowed].map((path) => `^${path}/`),
  },
}));

module.exports = {
  forbidden: [
    ...boundaryRules,
    {
      name: 'core-has-no-frameworks',
      comment: 'Domain logic must not depend on a web, queue or UI framework',
      severity: 'error',
      from: { path: '^packages/(core|contracts|db)/' },
      to: { path: `(^|node_modules/)(${frameworks.join('|')})(/|$)` },
    },
    {
      name: 'no-fakes-in-apps',
      comment: 'Fakes stand in for real services in tests only',
      severity: 'error',
      from: { path: '^apps/[^/]+/src/' },
      to: { path: '^packages/integrations/src/.*fake' },
    },
    {
      name: 'no-circular',
      comment: 'Circular imports hide responsibilities and break initialization order',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-unresolvable',
      comment: 'Every import must resolve to a declared dependency',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['(^|/)dist/'] },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'node', 'default'],
      extensions: ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.d.ts'],
    },
  },
};
