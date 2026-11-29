
import { getPrismaClient } from "@/lib/prisma";
import { validarServico } from "@/lib/servicos";

// Listar todos os serviços
export async function GET() {
  try {
    const prisma = getPrismaClient();

    const servicos = await prisma.servico.findMany({
      orderBy: { id_servico: "asc" },
    });

    const resultado = servicos.map((servico) => ({
      ...servico,
      id_servico: servico.id_servico.toString(),
    }));

    return Response.json(resultado);
  } catch (error) {
    console.error(error);

    return Response.json(
      { erro: "Não foi possível buscar os serviços." },
      { status: 500 }
    );
  }
}

// Cadastrar um serviço
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validacao = validarServico(body);

    if (validacao.erro || !validacao.data) {
      return Response.json(
        { erro: validacao.erro },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();

    const servico = await prisma.servico.create({
      data: validacao.data,
    });

    return Response.json(
      {
        ...servico,
        id_servico: servico.id_servico.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return Response.json(
      { erro: "Não foi possível cadastrar o serviço." },
      { status: 500 }
    );
  }
}
