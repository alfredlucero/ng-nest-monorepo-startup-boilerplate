import { type DynamicModule, Module } from '@nestjs/common';
import { WORKER_ENV, type WorkerEnv } from '../config/worker-env';
import { CronService } from '../cron/cron.service';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({})
export class AppModule {
  static forRoot(env: WorkerEnv): DynamicModule {
    return {
      module: AppModule,
      controllers: [AppController],
      providers: [
        { provide: WORKER_ENV, useValue: env },
        AppService,
        CronService,
      ],
    };
  }
}
