import { getPrismaClient } from "@/lib/prisma";
import {
  isAgendamentoOverlapError,
  isStatusAgendamento,
  serializarAgendamento,
} from "@/lib/agendamentos";

type Contexto = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, contexto: Contexto) {
  const { id } = await contexto.params;

  if (
    !/^[1-9]\d*$/.test(id) ||
    !Number.isSafeInteger(Number(id)) ||
    Number(id) <= 0
  ) {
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json(
      {
        erro:
          "Informe somente o campo status com um valor válido (PENDENTE, CONFIRMADO, EM_ANDAMENTO, CONCLUIDO, CANCELADO, NAO_COMPARECEU).",
      },
      { status: 400 }
    );
  }

  const dados = body as Record<string, unknown>;
  const statusVal = dados.status;

  if (
    Object.keys(dados).length !== 1 ||
    !isStatusAgendamento(statusVal)
  ) {
    return Response.json(
      {
        erro:
          "Informe somente o campo status com um valor válido (PENDENTE, CONFIRMADO, EM_ANDAMENTO, CONCLUIDO, CANCELADO, NAO_COMPARECEU).",
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();
    const agendamento = await prisma.agendamento.update({
      where: { id_agendamento: Number(id) },
      data: { status: statusVal },
    });

    return Response.json(
      {
        mensagem: "Status do agendamento atualizado com sucesso.",
        agendamento: serializarAgendamento(agendamento),
      },
      { status: 200 }
    );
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
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      return Response.json(
        { erro: "Agendamento não encontrado." },
        { status: 404 }
      );
    }

    console.error("Erro ao atualizar status do agendamento:", error);
    return Response.json(
      { erro: "Não foi possível atualizar o status do agendamento." },
      { status: 500 }
    );
  }
}
