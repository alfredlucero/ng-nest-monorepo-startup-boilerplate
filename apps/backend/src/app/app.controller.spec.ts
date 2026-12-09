import { Test } from '@nestjs/testing';
import { WORKER_ENV, type WorkerEnv } from '../config/worker-env';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const env: WorkerEnv = { ENVIRONMENT: 'local', APP_VERSION: 'abc123' };
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: WORKER_ENV, useValue: env }, AppService],
    }).compile();
    controller = moduleRef.get(AppController);
  });

  it('greets via the shared-types helper', () => {
    const res = controller.getHello('Ada');
    expect(res).toMatchObject({
      message: 'Hello, Ada!',
      environment: 'local',
      version: 'abc123',
    });
  });

  it('reports health', () => {
    expect(controller.getHealth().status).toBe('ok');
  });
});
