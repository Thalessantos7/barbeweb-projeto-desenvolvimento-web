import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const usuarioSelectSeguro = {
  id_usuario: true,
  nome: true,
  email: true,
  telefone: true,
  cpf: true,
  cep: true,
  tipo_usuario: true,
  criado_em: true,
};

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/usuario/[id] - Busca um usuário pelo ID
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);

    if (!id) {
      return NextResponse.json({ erro: "ID inválido." }, { status: 400 });
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: id },
      select: usuarioSelectSeguro,
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(usuario, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar usuário:", error);
    return NextResponse.json(
      { erro: "Erro interno ao buscar usuário." },
      { status: 500 }
    );
  }
}

// PATCH /api/usuario/[id] - Atualiza campos enviados do usuário
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);

    if (!id) {
      return NextResponse.json({ erro: "ID inválido." }, { status: 400 });
    }

    const body = await request.json();
    const { nome, email, senha_hash, telefone, cpf, cep, tipo_usuario } = body;

    const dadosAtualizacao = {
      ...(nome !== undefined ? { nome } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(senha_hash !== undefined ? { senha_hash } : {}),
      ...(telefone !== undefined ? { telefone } : {}),
      ...(cpf !== undefined ? { cpf } : {}),
      ...(cep !== undefined ? { cep } : {}),
      ...(tipo_usuario !== undefined ? { tipo_usuario } : {}),
    };

    if (Object.keys(dadosAtualizacao).length === 0) {
      return NextResponse.json(
        { erro: "Envie ao menos um campo para atualizar." },
        { status: 400 }
      );
    }

    const usuarioAtualizado = await prisma.usuario.update({
      where: { id_usuario: id },
      data: dadosAtualizacao,
      select: usuarioSelectSeguro,
    });

    return NextResponse.json(usuarioAtualizado, { status: 200 });
  } catch (error: unknown) {
    const prismaError = error as { code?: string };

    if (prismaError.code === "P2025") {
      return NextResponse.json(
        { erro: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    if (prismaError.code === "P2002") {
      return NextResponse.json(
        { erro: "E-mail ou CPF já está em uso por outro usuário." },
        { status: 409 }
      );
    }

    console.error("Erro ao atualizar usuário:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar usuário." },
      { status: 500 }
    );
  }
}

// DELETE /api/usuario/[id] - Remove um usuário pelo ID
export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);

    if (!id) {
      return NextResponse.json({ erro: "ID inválido." }, { status: 400 });
    }

    await prisma.usuario.delete({
      where: { id_usuario: id },
    });

    return NextResponse.json(
      { mensagem: "Usuário removido com sucesso." },
      { status: 200 }
    );
  } catch (error: unknown) {
    const prismaError = error as { code?: string };

    if (prismaError.code === "P2025") {
      return NextResponse.json(
        { erro: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    console.error("Erro ao remover usuário:", error);
    return NextResponse.json(
      { erro: "Erro interno ao remover usuário." },
      { status: 500 }
    );
  }
}