-- CreateTable
CREATE TABLE "journey_definitions" (
    "id" BIGSERIAL NOT NULL,
    "installation_id" BIGINT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" INTEGER NOT NULL DEFAULT 0,
    "published_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journey_phase_definitions" (
    "id" BIGSERIAL NOT NULL,
    "journey_definition_id" BIGINT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "phase_type" VARCHAR(50) NOT NULL DEFAULT 'manual',
    "color_preset" VARCHAR(50),
    "icon_preset" VARCHAR(50),
    "sequence" INTEGER NOT NULL,
    "visibility" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_phase_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journey_card_definitions" (
    "id" BIGSERIAL NOT NULL,
    "journey_phase_definition_id" BIGINT NOT NULL,
    "card_type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "sequence" INTEGER NOT NULL,
    "assigned_to_role" VARCHAR(50),
    "visibility" JSONB NOT NULL DEFAULT '{}',
    "form_id" VARCHAR(100),
    "form_name" VARCHAR(255),
    "form_fields" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_card_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journey_settings" (
    "id" BIGSERIAL NOT NULL,
    "journey_definition_id" BIGINT NOT NULL,
    "branding" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journey_instances" (
    "id" BIGSERIAL NOT NULL,
    "installation_id" BIGINT NOT NULL,
    "journey_definition_id" BIGINT NOT NULL,
    "ticket_id" BIGINT,
    "end_user_id" VARCHAR(100),
    "status" INTEGER NOT NULL DEFAULT 0,
    "current_phase_id" BIGINT,
    "progress" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journey_submissions" (
    "id" BIGSERIAL NOT NULL,
    "journey_instance_id" BIGINT NOT NULL,
    "journey_card_definition_id" BIGINT NOT NULL,
    "submitted_data" JSONB NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "journey_definitions_installation_id_idx" ON "journey_definitions"("installation_id");

-- CreateIndex
CREATE INDEX "journey_definitions_installation_id_status_idx" ON "journey_definitions"("installation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "journey_definitions_installation_id_name_deleted_at_key" ON "journey_definitions"("installation_id", "name", "deleted_at");

-- CreateIndex
CREATE INDEX "journey_phase_definitions_journey_definition_id_idx" ON "journey_phase_definitions"("journey_definition_id");

-- CreateIndex
CREATE INDEX "journey_phase_definitions_journey_definition_id_sequence_idx" ON "journey_phase_definitions"("journey_definition_id", "sequence");

-- CreateIndex
CREATE INDEX "journey_card_definitions_journey_phase_definition_id_idx" ON "journey_card_definitions"("journey_phase_definition_id");

-- CreateIndex
CREATE INDEX "journey_card_definitions_journey_phase_definition_id_sequen_idx" ON "journey_card_definitions"("journey_phase_definition_id", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "journey_settings_journey_definition_id_key" ON "journey_settings"("journey_definition_id");

-- CreateIndex
CREATE INDEX "journey_instances_installation_id_idx" ON "journey_instances"("installation_id");

-- CreateIndex
CREATE INDEX "journey_instances_installation_id_ticket_id_idx" ON "journey_instances"("installation_id", "ticket_id");

-- CreateIndex
CREATE INDEX "journey_instances_journey_definition_id_idx" ON "journey_instances"("journey_definition_id");

-- CreateIndex
CREATE INDEX "journey_submissions_journey_instance_id_idx" ON "journey_submissions"("journey_instance_id");

-- CreateIndex
CREATE INDEX "journey_submissions_journey_card_definition_id_idx" ON "journey_submissions"("journey_card_definition_id");

-- AddForeignKey
ALTER TABLE "journey_phase_definitions" ADD CONSTRAINT "journey_phase_definitions_journey_definition_id_fkey" FOREIGN KEY ("journey_definition_id") REFERENCES "journey_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_card_definitions" ADD CONSTRAINT "journey_card_definitions_journey_phase_definition_id_fkey" FOREIGN KEY ("journey_phase_definition_id") REFERENCES "journey_phase_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_settings" ADD CONSTRAINT "journey_settings_journey_definition_id_fkey" FOREIGN KEY ("journey_definition_id") REFERENCES "journey_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_instances" ADD CONSTRAINT "journey_instances_journey_definition_id_fkey" FOREIGN KEY ("journey_definition_id") REFERENCES "journey_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_instances" ADD CONSTRAINT "journey_instances_current_phase_id_fkey" FOREIGN KEY ("current_phase_id") REFERENCES "journey_phase_definitions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_submissions" ADD CONSTRAINT "journey_submissions_journey_instance_id_fkey" FOREIGN KEY ("journey_instance_id") REFERENCES "journey_instances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_submissions" ADD CONSTRAINT "journey_submissions_journey_card_definition_id_fkey" FOREIGN KEY ("journey_card_definition_id") REFERENCES "journey_card_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
