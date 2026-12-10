import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsInt, IsNotEmpty, Max, Min } from 'class-validator';
import { configValidationUtility } from '../setup/config-validation.utility';

@Injectable()
export class DatabaseConfig {
  @IsNotEmpty({ message: 'Set Env variable POSTGRES_HOST' })
  host: string;

  @IsInt({ message: 'POSTGRES_PORT must be an integer' })
  @Min(1)
  @Max(65535)
  port: number;

  @IsNotEmpty({ message: 'Set Env variable POSTGRES_USER' })
  username: string;

  @IsNotEmpty({ message: 'Set Env variable POSTGRES_PASSWORD' })
  password: string;

  @IsNotEmpty({ message: 'Set Env variable POSTGRES_DATABASE' })
  database: string;

  constructor(configService: ConfigService) {
    this.host = configService.getOrThrow<string>('POSTGRES_HOST');
    this.port = Number(configService.getOrThrow('POSTGRES_PORT'));
    this.username = configService.getOrThrow<string>('POSTGRES_USER');
    this.password = configService.getOrThrow<string>('POSTGRES_PASSWORD');
    this.database = configService.getOrThrow<string>('POSTGRES_DATABASE');

    configValidationUtility.validateConfig(this);
  }
}
