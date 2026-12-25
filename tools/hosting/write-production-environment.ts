import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/** Live Firebase project the hosted site must talk to. */
const LIVE_PROJECT_ID = 'portfolio-c9b8e';

/** File the production build reads. Git does not store it. */
const DESTINATION = resolve('libs/environment/src/environment.ts');

/**
 * Reads the production environment file from the deploy secret.
 * @returns File contents with LF line endings.
 */
function readProductionEnvironment(): string {
  const value = process.env['PORTFOLIO_PRODUCTION_ENVIRONMENT'] ?? '';
  if (value.trim().length === 0) {
    throw new Error('PORTFOLIO_PRODUCTION_ENVIRONMENT is not set.');
  }
  const normalized = value.replace(/\r\n/g, '\n');
  return normalized.endsWith('\n') ? normalized : `${normalized}\n`;
}

/**
 * Rejects an environment file that would publish the emulator build or skip App Check.
 * @param source Production environment file contents.
 */
function assertProductionEnvironment(source: string): void {
  const targetsLiveProject = source.includes(`projectId: '${LIVE_PROJECT_ID}'`)
    || source.includes(`projectId: "${LIVE_PROJECT_ID}"`);
  if (!targetsLiveProject) {
    throw new Error(`Production environment must target ${LIVE_PROJECT_ID}.`);
  }
  if (source.includes('demo-portfolio-v2')) {
    throw new Error('Production environment must not use the emulator project.');
  }
  if (!/production:\s*true/.test(source)) {
    throw new Error('Production environment must set production to true.');
  }
  const siteKey = source.match(/appCheckSiteKey:\s*['"]([^'"]+)['"]/)?.[1]?.trim() ?? '';
  if (siteKey.length === 0) {
    throw new Error('Production environment must include a non-empty appCheckSiteKey.');
  }
}

const source = readProductionEnvironment();
assertProductionEnvironment(source);
mkdirSync(dirname(DESTINATION), { recursive: true });
writeFileSync(DESTINATION, source, { encoding: 'utf8' });
