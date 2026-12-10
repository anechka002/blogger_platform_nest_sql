import { CqrsModule } from '@nestjs/cqrs';
import { Global, Module } from '@nestjs/common';
import { CoreConfig } from './core.config';
import { DatabaseConfig } from './database.config';

//глобальный модуль для провайдеров и модулей необходимых во всех частях приложения (например LoggerService, CqrsModule, etc...)
@Global()
@Module({
  imports: [CqrsModule],
  providers: [CoreConfig, DatabaseConfig],
  exports: [CoreConfig, DatabaseConfig, CqrsModule],
})
export class CoreModule {}
