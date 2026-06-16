import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('JWT Auth + Protected API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let projectId: number;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret';
    process.env.DB_PATH = ':memory:';

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/projects rejects request without JWT token', async () => {
    await request(app.getHttpServer()).get('/api/projects').expect(401);
  });

  it('/api/auth/register returns JWT token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'User', email: 'user@example.com', password: 'secret123' })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    accessToken = res.body.accessToken;
  });

  it('/api/projects accepts valid JWT token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'NestJS Final Project', description: 'Project with JWT and SQL' })
      .expect(201);

    expect(res.body.name).toBe('NestJS Final Project');
    projectId = res.body.id;
  });

  it('/api/tasks creates related CRUD data using JWT token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Create README', projectId })
      .expect(201);

    expect(res.body.title).toBe('Create README');
    expect(res.body.projectId).toBe(projectId);
  });
});
