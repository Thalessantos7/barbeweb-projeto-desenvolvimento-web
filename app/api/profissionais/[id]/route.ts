import { getPrismaClient } from "@/lib/prisma";
import { lerJson, validarProfissional } from "@/lib/profissionais";
import { Prisma } from "@/generated/prisma/client";

type ContextoProfissional = {
  params: Promise<{ id: string }>;
};

type TipoAtualizacao = "substituir" | "parcial";

async function obterIdProfissional(contexto: ContextoProfissional) {
  const { id } = await contexto.params;
  const idProfissional = Number(id);

  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(idProfissional)
    ? idProfissional
    : null;
}

function tratarErroAtualizacao(erro: unknown, tipo: TipoAtualizacao) {
  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    switch (erro.code) {
      case "P2025":
        return Response.json(
          { erro: "Profissional não encontrado." },
          { status: 404 },
        );
      case "P2002":
        return Response.json(
          { erro: "Já existe um profissional vinculado a esse usuário." },
          { status: 409 },
        );
      case "P2003":
        return Response.json(
          { erro: "Usuário não encontrado." },
          { status: 404 },
        );
    }
  }

  const acao =
    tipo === "substituir" ? "atualizar" : "atualizar parcialmente";
  console.error(`Erro ao ${acao} profissional:`, erro);
  return Response.json(
    { erro: `Não foi possível ${acao} o profissional.` },
    { status: 500 },
  );
}

export async function GET(
  _request: Request,
  contexto: ContextoProfissional,
) {
  const idProfissional = await obterIdProfissional(contexto);

  if (idProfissional === null) {
    return Response.json(
      { erro: "O id do profissional é inválido." },
      { status: 400 },
    );
  }

  try {
    const profissional = await getPrismaClient().profissional.findUnique({
      where: { idProfissional },
    });

    if (!profissional) {
      return Response.json(
        { erro: "Profissional não encontrado." },
        { status: 404 },
      );
    }

    return Response.json(profissional);
  } catch (erro) {
    console.error("Erro ao buscar profissional:", erro);
    return Response.json(
      { erro: "Não foi possível buscar o profissional." },
      { status: 500 },
    );
  }
}

async function atualizarProfissional(
  request: Request,
  contexto: ContextoProfissional,
  tipo: TipoAtualizacao,
) {
  const idProfissional = await obterIdProfissional(contexto);

  if (idProfissional === null) {
    return Response.json(
      { erro: "O id do profissional é inválido." },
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
      ? validarProfissional(corpo.dados, "substituir")
      : validarProfissional(corpo.dados, "parcial");

  if (!validacao.valido) {
    return Response.json({ erro: validacao.erro }, { status: 400 });
  }

  try {
    const profissional = await getPrismaClient().profissional.update({
      where: { idProfissional },
      data: validacao.dados,
    });

    return Response.json(profissional);
  } catch (erro) {
    return tratarErroAtualizacao(erro, tipo);
  }
}

export async function PUT(
  request: Request,
  contexto: ContextoProfissional,
) {
  return atualizarProfissional(request, contexto, "substituir");
}

export async function PATCH(
  request: Request,
  contexto: ContextoProfissional,
) {
  return atualizarProfissional(request, contexto, "parcial");
}

export async function DELETE(
  _request: Request,
  contexto: ContextoProfissional,
) {
  const idProfissional = await obterIdProfissional(contexto);

  if (idProfissional === null) {
    return Response.json(
      { erro: "O id do profissional é inválido." },
      { status: 400 },
    );
  }

  try {
    await getPrismaClient().profissional.delete({
      where: { idProfissional },
    });

    return new Response(null, { status: 204 });
  } catch (erro) {
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      erro.code === "P2025"
    ) {
      return Response.json(
        { erro: "Profissional não encontrado." },
        { status: 404 },
      );
    }

    console.error("Erro ao excluir profissional:", erro);
    return Response.json(
      { erro: "Não foi possível excluir o profissional." },
      { status: 500 },
    );
  }
}
