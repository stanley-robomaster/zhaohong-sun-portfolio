import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import YAML from 'yaml';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('GitHub Pages builds on master with the project Node version and deploys the artifact', () => {
  const workflow = YAML.parse(read('.github/workflows/deploy.yml'));
  assert.deepEqual(workflow.on.push.branches, ['master']);
  assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'));
  assert.deepEqual(workflow.permissions, {
    contents: 'read',
    pages: 'write',
    'id-token': 'write',
  });

  const build = workflow.jobs.build;
  assert.equal(build['runs-on'], 'ubuntu-latest');
  assert.ok(build.steps.some((step) => step.uses === 'actions/checkout@v7'));
  const astro = build.steps.find((step) => step.uses === 'withastro/action@v6');
  assert.ok(astro, 'official Astro build action is missing');
  assert.equal(String(astro.with['node-version']), read('.nvmrc').trim());

  const deploy = workflow.jobs.deploy;
  assert.equal(deploy.needs, 'build');
  assert.equal(deploy.environment.name, 'github-pages');
  assert.equal(deploy.environment.url, '${{ steps.deployment.outputs.page_url }}');
  assert.ok(deploy.steps.some((step) => step.id === 'deployment' && step.uses === 'actions/deploy-pages@v5'));
});
