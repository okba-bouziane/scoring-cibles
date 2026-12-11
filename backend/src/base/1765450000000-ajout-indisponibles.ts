import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AjoutIndisponibles1765450000000 implements MigrationInterface {
  name = 'AjoutIndisponibles1765450000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE cible ADD COLUMN indisponibles text[] NOT NULL DEFAULT '{}'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE cible DROP COLUMN indisponibles`);
  }
}
