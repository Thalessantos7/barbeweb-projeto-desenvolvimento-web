-- CreateTable
CREATE TABLE "agendamento" (
    "id_agendamento" SERIAL NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "id_profissional" INTEGER NOT NULL,
    "id_servico" BIGINT NOT NULL,
    "inicio" TIMESTAMPTZ(6) NOT NULL,
    "fim" TIMESTAMPTZ(6) NOT NULL,
    "status" "StatusAgendamento" NOT NULL DEFAULT 'PENDENTE',
    "valor_cobrado" DECIMAL(10,2) NOT NULL,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agendamento_pkey" PRIMARY KEY ("id_agendamento"),
    CONSTRAINT "agendamento_fim_maior_inicio_check" CHECK ("fim" > "inicio"),
    CONSTRAINT "agendamento_valor_cobrado_check" CHECK ("valor_cobrado" >= 0)
);

-- Prevent overlapping appointments for the same professional while a booking is active.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "agendamento"
ADD CONSTRAINT "agendamento_sem_sobreposicao"
EXCLUDE USING gist (
    "id_profissional" WITH =,
    tstzrange("inicio", "fim", '[)') WITH &&
)
WHERE ("status" IN ('PENDENTE', 'CONFIRMADO', 'EM_ANDAMENTO'));

-- AddForeignKey
ALTER TABLE "agendamento"
ADD CONSTRAINT "agendamento_id_cliente_fkey"
FOREIGN KEY ("id_cliente") REFERENCES "usuario"("id_usuario")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento"
ADD CONSTRAINT "agendamento_id_profissional_fkey"
FOREIGN KEY ("id_profissional") REFERENCES "profissional"("id_profissional")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento"
ADD CONSTRAINT "agendamento_id_servico_fkey"
FOREIGN KEY ("id_servico") REFERENCES "servico"("id_servico")
ON DELETE RESTRICT ON UPDATE CASCADE;
