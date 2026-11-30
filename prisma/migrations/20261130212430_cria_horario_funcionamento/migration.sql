-- CreateTable
CREATE TABLE "horario_funcionamento" (
    "id_horario" SERIAL NOT NULL,
    "id_profissional" INTEGER NOT NULL,
    "dia_semana" INTEGER NOT NULL,
    "hora_inicio" VARCHAR(5) NOT NULL,
    "hora_fim" VARCHAR(5) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "horario_funcionamento_pkey" PRIMARY KEY ("id_horario")
);

-- AddForeignKey
ALTER TABLE "horario_funcionamento" ADD CONSTRAINT "horario_funcionamento_id_profissional_fkey" FOREIGN KEY ("id_profissional") REFERENCES "profissional"("id_profissional") ON DELETE CASCADE ON UPDATE CASCADE;
