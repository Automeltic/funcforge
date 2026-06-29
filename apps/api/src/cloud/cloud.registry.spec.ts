import { AwsAdapter } from './aws.adapter';
import { AzureAdapter } from './azure.adapter';
import { GcpAdapter } from './gcp.adapter';
import { CloudRegistry } from './cloud.registry';

const awsCreds = { accessKeyId: 'x', secretAccessKey: 'y', region: 'us-east-1' };
const azureCreds = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub' };
const gcpCreds = { projectId: 'p', serviceAccountJson: '{}' };

describe('Cloud Adapters', () => {
  let registry: CloudRegistry;

  beforeAll(() => {
    registry = new CloudRegistry(new AwsAdapter(), new AzureAdapter(), new GcpAdapter());
  });

  it('returns correct adapter per provider', () => {
    expect(registry.get('aws').provider).toBe('aws');
    expect(registry.get('azure').provider).toBe('azure');
    expect(registry.get('gcp').provider).toBe('gcp');
  });

  it('aws deploys and invokes', async () => {
    const aws = registry.get('aws');
    const dep = await aws.deploy({
      functionName: 'fn',
      runtime: 'nodejs18',
      code: 'code',
      config: { memory: 128, timeout: 5, envVars: {} },
      environment: 'dev',
      credentials: awsCreds,
      versionTag: 'v1.0.0',
    });
    expect(dep.status).toBe('succeeded');
    expect(dep.cloudDeploymentId).toContain('aws-lambda');

    const inv = await aws.invoke({ functionName: 'fn', payload: { hi: 1 }, credentials: awsCreds });
    expect(inv.statusCode).toBe(200);
  });

  it('aws throws on missing credentials', async () => {
    const aws = registry.get('aws');
    await expect(
      aws.invoke({ functionName: 'fn', payload: {}, credentials: { accessKeyId: 'x' } as any }),
    ).rejects.toThrow(/secretAccessKey/);
  });

  it('azure fetches metrics', async () => {
    const m = await registry.get('azure').fetchMetrics({
      functionName: 'fn',
      credentials: azureCreds,
      windowMinutes: 5,
    });
    expect(m.invocations).toBeGreaterThan(0);
    expect(m.estimatedCostUsd).toBeGreaterThanOrEqual(0);
  });

  it('gcp deploys successfully', async () => {
    const dep = await registry.get('gcp').deploy({
      functionName: 'fn',
      runtime: 'python3.9',
      code: 'code',
      config: { memory: 256, timeout: 10, envVars: {} },
      environment: 'staging',
      credentials: gcpCreds,
      versionTag: 'v1.0.0',
    });
    expect(dep.status).toBe('succeeded');
  });
});