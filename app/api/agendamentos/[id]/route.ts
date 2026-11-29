import { getPrismaClient } from "@/lib/prisma";
import {
  isAgendamentoOverlapError,
  validarAgendamento,
  serializarAgendamento,
} from "@/lib/agendamentos";

type Contexto = {
  params: Promise<{ id: string }>;
};

async function obterId(contexto: Contexto): Promise<number | null> {
  const { id } = await contexto.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return null;
  }

  const num = Number(id);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return null;
  }

  return num;
}

export async function GET(_request: Request, contexto: Contexto) {
  const id = await obterId(contexto);

  if (id === null) {
    return Response.json(
      { erro: "ID do agendamento inválido." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();
    const agendamento = await prisma.agendamento.findUnique({
      where: { id_agendamento: id },
    });

    if (!agendamento) {
      return Response.json(
        { erro: "Agendamento não encontrado." },
        { status: 404 }
      );
    }

    return Response.json(serializarAgendamento(agendamento), { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar agendamento por ID:", error);
    return Response.json(
      { erro: "Não foi possível buscar o agendamento." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, contexto: Contexto) {
  const id = await obterId(contexto);

  if (id === null) {
    return Response.json(
      { erro: "ID do agendamento inválido." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { erro: "O corpo da requisição deve conter JSON válido." },
      { status: 400 }
    );
  }

  const validacao = validarAgendamento(body, true);
  if (validacao.erro || !validacao.data) {
    return Response.json(
      { erro: validacao.erro || "Dados inválidos." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();

    if (
      (validacao.data.inicio && !validacao.data.fim) ||
      (!validacao.data.inicio && validacao.data.fim)
    ) {
      const atual = await prisma.agendamento.findUnique({
        where: { id_agendamento: id },
      });
      if (!atual) {
        return Response.json(
          { erro: "Agendamento não encontrado." },
          { status: 404 }
        );
      }
      const inicioEfetivo = validacao.data.inicio ?? atual.inicio;
      const fimEfetivo = validacao.data.fim ?? atual.fim;
      if (fimEfetivo.getTime() <= inicioEfetivo.getTime()) {
        return Response.json(
          { erro: "A data/hora de fim deve ser posterior à data/hora de início." },
          { status: 400 }
        );
      }
    }

    const agendamento = await prisma.agendamento.update({
      where: { id_agendamento: id },
      data: validacao.data,
    });

    return Response.json(serializarAgendamento(agendamento), { status: 200 });
  } catch (error) {
    if (isAgendamentoOverlapError(error)) {
      return Response.json(
        { erro: "O horário conflita com outro agendamento deste profissional." },
        { status: 409 }
      );
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error
    ) {
      const prismaError = error as { code: string };
      if (prismaError.code === "P2025") {
        return Response.json(
          { erro: "Agendamento não encontrado." },
          { status: 404 }
        );
      }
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

    console.error("Erro ao atualizar agendamento:", error);
    return Response.json(
      { erro: "Não foi possível atualizar o agendamento." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, contexto: Contexto) {
  const id = await obterId(contexto);

  if (id === null) {
    return Response.json(
      { erro: "ID do agendamento inválido." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();
    await prisma.agendamento.delete({
      where: { id_agendamento: id },
    });

    return Response.json(
      { mensagem: "Agendamento excluído com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error
    ) {
      const prismaError = error as { code: string };
      if (prismaError.code === "P2025") {
        return Response.json(
          { erro: "Agendamento não encontrado." },
          { status: 404 }
        );
      }
    }

    console.error("Erro ao excluir agendamento:", error);
    return Response.json(
      { erro: "Não foi possível excluir o agendamento." },
      { status: 500 }
    );
  }
}
