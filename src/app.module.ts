import { configModule } from './dynamic-config-module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserAccountsModule } from './modules/user-accounts/user-accounts.module';
import { BloggersPlatformModule } from './modules/bloggers-platform/bloggers-platform.module';
import { CoreModule } from './core/core.module';
import { TestingModule } from './modules/testing/testing.module';
import { APP_FILTER } from '@nestjs/core';
import { DomainHttpExceptionsFilter } from './core/exceptions/filters/domain-exceptions.filter';
import { AllHttpExceptionsFilter } from './core/exceptions/filters/all-exceptions.filter';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseConfig } from './core/database.config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [DatabaseConfig],

      useFactory: (config: DatabaseConfig) => ({
        type: 'postgres',

        host: config.host,
        port: config.port,
        username: config.username,
        password: config.password,
        database: config.database,

        // Добавляет в подключение сущности, зарегистрированные в модулях через TypeOrmModule.forFeature([SomeEntity]).
        autoLoadEntities: true,

        // схему теперь меняют миграции
        synchronize: false,

        // Выводит логи TypeORM, в том числе выполняемые SQL-запросы.
        // Помогает разобраться, что происходит с базой.
        logging: true,
      }),
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 10000,
        limit: 5,
      },
    ]),
    configModule,
    UserAccountsModule,
    BloggersPlatformModule,
    TestingModule,
    CoreModule, //вынесли конфигурацию в отдельный файл
    ScheduleModule.forRoot(), // планировщик: он запускает функцию по расписанию
  ],
  controllers: [AppController],
  providers: [
    AppService,
    //регистрация глобальных exception filters
    //важен порядок регистрации! Первым сработает DomainHttpExceptionsFilter!
    {
      provide: APP_FILTER,
      useClass: AllHttpExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: DomainHttpExceptionsFilter,
    },
  ],
})
export class AppModule {}
