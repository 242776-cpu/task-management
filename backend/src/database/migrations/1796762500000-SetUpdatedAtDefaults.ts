import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetUpdatedAtDefaults1796762500000 implements MigrationInterface {
  name = 'SetUpdatedAtDefaults1796762500000';

  private readonly tables = [
    'User',
    'Department',
    'Task',
    'TaskSubtask',
    'TaskComment',
    'TaskModification',
    'TaskRequirement',
    'TaskWorkLog',
    'TaskVideo',
    'TaskImage',
    'TaskDocument',
    'TaskEmployeeDescription',
  ];

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of this.tables) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of this.tables) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ALTER COLUMN "updatedAt" DROP DEFAULT;`,
      );
    }
  }
}
