import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDatabaseConstraintsAndIndexes1796762000000 implements MigrationInterface {
  name = 'AddDatabaseConstraintsAndIndexes1796762000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Ensure no orphaned taskId references exist in Notification before adding FK
    await queryRunner.query(`
      UPDATE "Notification"
      SET "taskId" = NULL
      WHERE "taskId" IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM "Task" t WHERE t."id" = "Notification"."taskId");
    `);

    // 2. Add foreign key from Notification.taskId -> Task.id (idempotent)
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_Notification_taskId'
        ) THEN
          ALTER TABLE "Notification"
            ADD CONSTRAINT "FK_Notification_taskId"
            FOREIGN KEY ("taskId") REFERENCES "Task"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;
      END $$;
    `);

    // 3. Add UNIQUE constraint on TaskModification (taskId, modificationNo)
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'UQ_TaskModification_task_no'
        ) THEN
          ALTER TABLE "TaskModification"
            ADD CONSTRAINT "UQ_TaskModification_task_no"
            UNIQUE ("taskId", "modificationNo");
        END IF;
      END $$;
    `);

    // 4. Add CHECK constraints for data integrity
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_TaskModification_no_positive'
        ) THEN
          ALTER TABLE "TaskModification"
            ADD CONSTRAINT "CHK_TaskModification_no_positive"
            CHECK ("modificationNo" > 0);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_User_email_nonempty'
        ) THEN
          ALTER TABLE "User"
            ADD CONSTRAINT "CHK_User_email_nonempty"
            CHECK (length(trim("email")) > 0);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_Task_title_nonempty'
        ) THEN
          ALTER TABLE "Task"
            ADD CONSTRAINT "CHK_Task_title_nonempty"
            CHECK (length(trim("title")) > 0);
        END IF;
      END $$;
    `);

    // 5. Add performance indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_Task_dueDate" ON "Task" ("dueDate");
      CREATE INDEX IF NOT EXISTS "IDX_Task_updatedAt" ON "Task" ("updatedAt" DESC);
      CREATE INDEX IF NOT EXISTS "IDX_Notification_user_read" ON "Notification" ("userId", "isRead");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_Notification_user_read";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_Task_updatedAt";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_Task_dueDate";`);
    await queryRunner.query(`ALTER TABLE "Task" DROP CONSTRAINT IF EXISTS "CHK_Task_title_nonempty";`);
    await queryRunner.query(`ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "CHK_User_email_nonempty";`);
    await queryRunner.query(`ALTER TABLE "TaskModification" DROP CONSTRAINT IF EXISTS "CHK_TaskModification_no_positive";`);
    await queryRunner.query(`ALTER TABLE "TaskModification" DROP CONSTRAINT IF EXISTS "UQ_TaskModification_task_no";`);
    await queryRunner.query(`ALTER TABLE "Notification" DROP CONSTRAINT IF EXISTS "FK_Notification_taskId";`);
  }
}
