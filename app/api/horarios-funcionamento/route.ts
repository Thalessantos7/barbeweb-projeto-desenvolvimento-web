import { getPrismaClient } from "@/lib/prisma";
import {
  lerJson,
  validarHorarioFuncionamento,
} from "@/lib/horarios-funcionamento";
import { Prisma } from "@/generated/prisma/client";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idProfissionalParam = searchParams.get("id_profissional");

    let where = {};

    if (idProfissionalParam !== null) {
      const idProfissional = Number(idProfissionalParam);
      if (
        !/^[1-9]\d*$/.test(idProfissionalParam) ||
        !Number.isSafeInteger(idProfissional)
      ) {
        return Response.json(
          { erro: "O parâmetro id_profissional é inválido." },
          { status: 400 },
        );
      }
      where = { id_profissional: idProfissional };
    }

    const prisma = getPrismaClient();
    const horarios = await prisma.horarioFuncionamento.findMany({
      where,
      orderBy: [{ id_profissional: "asc" }, { dia_semana: "asc" }],
    });

    return Response.json(horarios);
  } catch (error) {
    console.error("Erro ao listar horários de funcionamento:", error);
    return Response.json(
      { erro: "Não foi possível listar os horários de funcionamento." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const body = await lerJson(request);

  if (!body.valido) {
    return Response.json(
      { erro: "O corpo da requisição deve conter JSON válido." },
      { status: 400 },
    );
  }

  const validacao = validarHorarioFuncionamento(body.dados);

  if (!validacao.valido) {
    return Response.json({ erro: validacao.erro }, { status: 400 });
  }

  try {
    const prisma = getPrismaClient();
    const horario = await prisma.horarioFuncionamento.create({
      data: validacao.dados,
    });

    return Response.json(horario, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return Response.json(
          { erro: "Profissional não encontrado." },
          { status: 404 },
        );
      }
    }

    console.error("Erro ao criar horário de funcionamento:", error);
    return Response.json(
      { erro: "Não foi possível criar o horário de funcionamento." },
      { status: 500 },
    );
  }
}