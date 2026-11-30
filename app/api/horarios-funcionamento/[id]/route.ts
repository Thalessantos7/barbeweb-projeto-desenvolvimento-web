import { getPrismaClient } from "@/lib/prisma";
import {
  lerJson,
  validarHorarioFuncionamento,
} from "@/lib/horarios-funcionamento";
import { Prisma } from "@/generated/prisma/client";

type ContextoHorario = {
  params: Promise<{ id: string }>;
};

type TipoAtualizacao = "substituir" | "parcial";

async function obterIdHorario(contexto: ContextoHorario) {
  const { id } = await contexto.params;
  const idHorario = Number(id);

  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(idHorario)
    ? idHorario
    : null;
}

function tratarErroAtualizacao(erro: unknown, tipo: TipoAtualizacao) {
  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    switch (erro.code) {
      case "P2025":
        return Response.json(
          { erro: "Horário de funcionamento não encontrado." },
          { status: 404 },
        );
      case "P2003":
        return Response.json(
          { erro: "Profissional não encontrado." },
          { status: 404 },
        );
    }
  }

  const acao =
    tipo === "substituir" ? "atualizar" : "atualizar parcialmente";
  console.error(`Erro ao ${acao} horário de funcionamento:`, erro);
  return Response.json(
    { erro: `Não foi possível ${acao} o horário de funcionamento.` },
    { status: 500 },
  );
}

export async function GET(
  _request: Request,
  contexto: ContextoHorario,
) {
  const idHorario = await obterIdHorario(contexto);

  if (idHorario === null) {
    return Response.json(
      { erro: "O id do horário de funcionamento é inválido." },
      { status: 400 },
    );
  }

  try {
    const horario = await getPrismaClient().horarioFuncionamento.findUnique({
      where: { id_horario: idHorario },
    });

    if (!horario) {
      return Response.json(
        { erro: "Horário de funcionamento não encontrado." },
        { status: 404 },
      );
    }

    return Response.json(horario);
  } catch (erro) {
    console.error("Erro ao buscar horário de funcionamento:", erro);
    return Response.json(
      { erro: "Não foi possível buscar o horário de funcionamento." },
      { status: 500 },
    );
  }
}

async function atualizarHorario(
  request: Request,
  contexto: ContextoHorario,
  tipo: TipoAtualizacao,
) {
  const idHorario = await obterIdHorario(contexto);

  if (idHorario === null) {
    return Response.json(
      { erro: "O id do horário de funcionamento é inválido." },
      { status: 400 },
    );
  }

  const corpo = await lerJson(request);
  if (!corpo.valido) {
    return Response.json(
      { erro: "O corpo da requisição deve conter JSON válido." },
      { status: 400 },
    );
  }

  const validacao =
    tipo === "substituir"
      ? validarHorarioFuncionamento(corpo.dados, "substituir")
      : validarHorarioFuncionamento(corpo.dados, "parcial");

  if (!validacao.valido) {
    return Response.json({ erro: validacao.erro }, { status: 400 });
  }

  try {
    const horario = await getPrismaClient().horarioFuncionamento.update({
      where: { id_horario: idHorario },
      data: validacao.dados,
    });

    return Response.json(horario);
  } catch (erro) {
    return tratarErroAtualizacao(erro, tipo);
  }
}

export async function PUT(
  request: Request,
  contexto: ContextoHorario,
) {
  return atualizarHorario(request, contexto, "substituir");
}

export async function PATCH(
  request: Request,
  contexto: ContextoHorario,
) {
  return atualizarHorario(request, contexto, "parcial");
}

export async function DELETE(
  _request: Request,
  contexto: ContextoHorario,
) {
  const idHorario = await obterIdHorario(contexto);

  if (idHorario === null) {
    return Response.json(
      { erro: "O id do horário de funcionamento é inválido." },
      { status: 400 },
    );
  }

  try {
    await getPrismaClient().horarioFuncionamento.delete({
      where: { id_horario: idHorario },
    });

    return new Response(null, { status: 204 });
  } catch (erro) {
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      erro.code === "P2025"
    ) {
      return Response.json(
        { erro: "Horário de funcionamento não encontrado." },
        { status: 404 },
      );
    }

    console.error("Erro ao excluir horário de funcionamento:", erro);
    return Response.json(
      { erro: "Não foi possível excluir o horário de funcionamento." },
      { status: 500 },
    );
  }
}