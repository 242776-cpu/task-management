import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuditLogTable1796763000000 implements MigrationInterface {
  name = 'CreateAuditLogTable1796763000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "AuditLog" (
        "id" text PRIMARY KEY,
        "actorId" text NULL,
        "actorEmail" text NULL,
        "actorRole" text NULL,
        "action" text NOT NULL,
        "resource" text NOT NULL,
        "resourceId" text NULL,
        "details" text NULL,
        "ipAddress" text NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog" ("createdAt")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog" ("actorId")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "AuditLog_resource_idx" ON "AuditLog" ("resource", "resourceId")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "AuditLog"');
  }
}
