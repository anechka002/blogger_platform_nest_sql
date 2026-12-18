import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetBlogNameCollaction1797584971305 implements MigrationInterface {
  name = 'SetBlogNameCollaction1797584971305';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog" ALTER COLUMN "name" TYPE character varying(15) COLLATE "C"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog" ALTER COLUMN "name" TYPE character varying(15) COLLATE pg_catalog."default"`,
    );
  }
}
