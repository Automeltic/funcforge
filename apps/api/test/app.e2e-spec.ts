import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import IORedis from 'ioredis';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { AppModule } from '../src/app.module';
import { QueueService, DEPLOYMENT_QUEUE } from '../src/queue/queue.service';
import type { DeploymentJobPayload } from '@funcforge/shared';
import { ensureTestDb, resetDb, closeDb } from './db-helper';
import { PrismaService } from '../src/prisma/prisma.module';

class MockQueueService {
  async enqueueDeployment(payload: DeploymentJobPayload): Promise<string> {
    // Process inline so deployments succeed in tests without Redis
    return 'mock-job-id';
  }
}

describe('FuncForge API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let orgId: string;

  beforeAll(async () => {
    const prismaClient = await ensureTestDb();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(QueueService)
      .useValue(new MockQueueService())
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();

    prisma = app.get(PrismaService);
    await resetDb(prisma);
  }, 60000);

  afterAll(async () => {
    await app.close();
    await closeDb(prisma as any);
  });

  it('health check', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('signup + login flow', async () => {
    const signup = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ email: 'tester@funcforge.dev', password: 'password123', orgName: 'FuncForge Inc' });
    expect(signup.status).toBe(201);
    expect(signup.body.accessToken).toBeDefined();
    token = signup.body.accessToken;
    orgId = signup.body.user.orgId;

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'tester@funcforge.dev', password: 'password123' });
    expect(login.status).toBe(201);
    expect(login.body.accessToken).toBeDefined();
  });

  it('GET /auth/me', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('tester@funcforge.dev');
  });

  it('upsert AWS credential', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({
        provider: 'aws',
        payload: { accessKeyId: 'AKIA', secretAccessKey: 'secret', region: 'us-east-1' },
      });
    expect(res.status).toBe(201);
    expect(res.body.provider).toBe('aws');
  });

  let functionId: string;
  let versionId: string;

  it('create function', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/functions')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'hello-fn', runtime: 'nodejs18', cloudTarget: 'aws' });
    expect(res.status).toBe(201);
    functionId = res.body.id;
  });

  it('create version', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/functions/${functionId}/versions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: 'exports.handler = async () => ({ statusCode: 200 });',
        config: { memory: 128, timeout: 5, envVars: { FOO: 'bar' } },
      });
    expect(res.status).toBe(201);
    versionId = res.body.id;
    expect(res.body.versionTag).toMatch(/^v/);
  });

  it('invoke function', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/functions/${functionId}/invoke`)
      .set('Authorization', `Bearer ${token}`)
      .send({ payload: { hello: 'world' } });
    expect(res.status).toBe(201);
    expect(res.body.statusCode).toBe(200);
  });

  it('trigger deployment (queued)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/functions/${functionId}/deploy`)
      .set('Authorization', `Bearer ${token}`)
      .send({ versionId, environment: 'production', rollbackOnError: true });
    expect(res.status).toBe(201);
    expect(res.body.deploymentId).toBeDefined();
    expect(res.body.status).toBe('queued');
  });

  it('list deployments', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/functions/${functionId}/deployments`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('create second version and rollback', async () => {
    const v2 = await request(app.getHttpServer())
      .post(`/api/functions/${functionId}/versions`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'exports.handler = async () => ({ statusCode: 201 });', config: { memory: 256, timeout: 10, envVars: {} } });
    expect(v2.status).toBe(201);

    const res = await request(app.getHttpServer())
      .post(`/api/functions/${functionId}/rollback`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('rolled_back');
  });

  it('get metrics (empty)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/functions/${functionId}/metrics`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.functionId).toBe(functionId);
  });

  it('env-templates list', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/env-templates')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(3);
  });

  it('pipelines CRUD', async () => {
    const create = await request(app.getHttpServer())
      .post('/api/pipelines')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'My Pipeline', graph: { nodes: [], edges: [] } });
    expect(create.status).toBe(201);

    const list = await request(app.getHttpServer())
      .get('/api/pipelines')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(1);

    const get = await request(app.getHttpServer())
      .get(`/api/pipelines/${create.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(get.status).toBe(200);
    expect(get.body.name).toBe('My Pipeline');
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app.getHttpServer()).get('/api/functions');
    expect(res.status).toBe(401);
  });
});