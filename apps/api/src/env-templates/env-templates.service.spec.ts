import { EnvTemplatesService } from './env-templates.service';

describe('EnvTemplatesService', () => {
  const service = new EnvTemplatesService();

  it('lists 3 environments with 3 providers each', () => {
    const list = service.list();
    expect(list).toHaveLength(3);
    for (const env of list) {
      expect(env.providers).toHaveLength(3);
    }
  });

  it('returns dev template with low memory', () => {
    const cfg = service.get('dev', 'aws');
    expect(cfg.memory).toBe(128);
    expect(cfg.envVars.NODE_ENV).toBe('development');
  });

  it('returns production template with high concurrency', () => {
    const cfg = service.get('production', 'gcp');
    expect(cfg.concurrency).toBe(100);
    expect(cfg.envVars.NODE_ENV).toBe('production');
  });
});