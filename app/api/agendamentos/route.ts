import { getPrismaClient } from "@/lib/prisma";
import { Prisma, type StatusAgendamento } from "@/generated/prisma/client";
import {
  isAgendamentoOverlapError,
  isStatusAgendamento,
  serializarAgendamento,
  validarAgendamento,
  validarDataHoraISO,
} from "@/lib/agendamentos";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const searchParams = url.searchParams;

    const where: {
      status?: StatusAgendamento;
      id_profissional?: number;
      id_cliente?: number;
      inicio?: Date;
    } = {};

    const statusParam = searchParams.get("status");
    if (statusParam !== null) {
      if (!isStatusAgendamento(statusParam)) {
        return Response.json(
          { erro: "O filtro status informado é inválido." },
          { status: 400 }
        );
      }
      where.status = statusParam;
    }

    const idProfissionalParam = searchParams.get("id_profissional");
    if (idProfissionalParam !== null) {
      if (
        !/^[1-9]\d*$/.test(idProfissionalParam) ||
        !Number.isSafeInteger(Number(idProfissionalParam))
      ) {
        return Response.json(
          { erro: "O filtro id_profissional deve ser um número inteiro positivo." },
          { status: 400 }
        );
      }
      where.id_profissional = Number(idProfissionalParam);
    }

    const idClienteParam = searchParams.get("id_cliente");
    if (idClienteParam !== null) {
      if (
        !/^[1-9]\d*$/.test(idClienteParam) ||
        !Number.isSafeInteger(Number(idClienteParam))
      ) {
        return Response.json(
          { erro: "O filtro id_cliente deve ser um número inteiro positivo." },
          { status: 400 }
        );
      }
      where.id_cliente = Number(idClienteParam);
    }

    const inicioParam = searchParams.get("inicio");
    if (inicioParam !== null) {
      const inicioDate = validarDataHoraISO(inicioParam);
      if (inicioDate === null) {
        return Response.json(
          { erro: "O filtro inicio deve ser uma data/hora ISO 8601 válida." },
          { status: 400 }
        );
      }
      where.inicio = inicioDate;
    }

    const prisma = getPrismaClient();
    const agendamentos = await prisma.agendamento.findMany({
      where,
      orderBy: [{ inicio: "asc" }, { id_agendamento: "asc" }],
    });

    return Response.json(agendamentos.map(serializarAgendamento), {
      status: 200,
    });
  } catch (error) {
    console.error("Erro ao listar agendamentos:", error);
    return Response.json(
      { erro: "Não foi possível listar os agendamentos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { erro: "O corpo da requisição deve conter JSON válido." },
      { status: 400 }
    );
  }

  const validacao = validarAgendamento(body, false);
  if (validacao.erro || !validacao.data) {
    return Response.json(
      { erro: validacao.erro || "Dados inválidos." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();
    const agendamento = await prisma.agendamento.create({
      data: validacao.data,
    });

    return Response.json(serializarAgendamento(agendamento), { status: 201 });
  } catch (error) {
    if (isAgendamentoOverlapError(error)) {
      return Response.json(
        { erro: "O horário conflita com outro agendamento deste profissional." },
        { status: 409 }
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      (error && typeof error === "object" && "code" in error)
    ) {
      const prismaError = error as { code: string };
      if (prismaError.code === "P2002") {
        return Response.json(
          {
            erro: "Este profissional já possui um agendamento neste horário de início.",
          },
          { status: 409 }
        );
      }
      if (prismaError.code === "P2003") {
        return Response.json(
          {
            erro: "Cliente, profissional ou serviço informado não foi encontrado.",
          },
          { status: 404 }
        );
      }
    }

    console.error("Erro ao criar agendamento:", error);
    return Response.json(
      { erro: "Não foi possível criar o agendamento." },
      { status: 500 }
    );
  }
}
