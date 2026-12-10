// конфигуряция для миграций
import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config({ path: '.env.development' });

export default new DataSource({
  type: 'postgres',

  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  username: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DATABASE,

  synchronize: false,
  migrations: ['migrations/*.ts'],
  entities: ['src/**/*.entity.ts'],
});
