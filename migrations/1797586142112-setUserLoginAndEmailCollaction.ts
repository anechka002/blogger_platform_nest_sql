import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetUserLoginAndEmailCollaction1797586142112 implements MigrationInterface {
  name = 'SetUserLoginAndEmailCollaction1797586142112';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "login" TYPE character varying(100) COLLATE "C"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "email" TYPE character varying(200) COLLATE "C"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "email" TYPE character varying(200) COLLATE pg_catalog."default"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "login" TYPE character varying(100) COLLATE pg_catalog."default"`,
    );
  }
}
