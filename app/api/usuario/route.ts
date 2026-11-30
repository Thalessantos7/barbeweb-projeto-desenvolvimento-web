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

// GET /api/usuario - Lista todos os usuários (sem expor senha_hash)
export async function GET() {
    try {
        const usuarios = await prisma.usuario.findMany({
            select: usuarioSelectSeguro,
            orderBy: { id_usuario: "asc" },
    });

    return NextResponse.json(usuarios, { status: 200 });
    } catch (error) {

    console.error("Erro ao buscar usuários:", error);
    return NextResponse.json(
        { erro: "Erro interno ao buscar usuários." },
        { status: 500 }
    );
    }
}

// POST /api/usuario - Cria um novo usuário
export async function POST(request: NextRequest) {
    try {
    const body = await request.json();
    const { nome, email, senha_hash, telefone, cpf, cep, tipo_usuario } = body;

    if (!nome || !email || !senha_hash || !cpf) {
        return NextResponse.json(
        { erro: "Campos obrigatórios: nome, email, senha_hash e cpf." },
        { status: 400 }
        );
    }

    const existente = await prisma.usuario.findFirst({
        where: {
            OR: [{ email }, { cpf }],
        },
    });

    if (existente) {
        return NextResponse.json(
            { erro: "Já existe um usuário cadastrado com este e-mail ou CPF." },
            { status: 409 }
        );
    }

    const novoUsuario = await prisma.usuario.create({
        data: {
            nome,
            email,
            senha_hash,
            telefone: telefone ?? null,
            cpf,
            cep: cep ?? null,
            ...(tipo_usuario ? { tipo_usuario } : {}),
        },
        select: usuarioSelectSeguro,
    });

    return NextResponse.json(novoUsuario, { status: 201 });
    } catch (error) {
        console.error("Erro ao criar usuário:", error);
        return NextResponse.json(
            { erro: "Erro interno ao criar usuário." },
            { status: 500 }
    );
    }
}