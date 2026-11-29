
export type ServicoInput = {
  nome: string;
  descricao?: string | null;
  preco: number;
  duracao_minutos: number;
  ativo?: boolean;
};

type Resultado<T> = {
  data?: T;
  erro?: string;
};

export function validarServico<P extends boolean = false>(
  body: unknown,
  parcial: P = false as P
): Resultado<P extends true ? Partial<ServicoInput> : ServicoInput> {
  type Dados = P extends true ? Partial<ServicoInput> : ServicoInput;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { erro: "Informe um objeto válido." };
  }

  const dados = body as Record<string, unknown>;
  const data: Partial<ServicoInput> = {};

  const permitidos = [
    "nome",
    "descricao",
    "preco",
    "duracao_minutos",
    "ativo",
  ];

  // Impedir campos desconhecidos
  for (const campo of Object.keys(dados)) {
    if (!permitidos.includes(campo)) {
      return { erro: "A requisição contém campos inválidos." };
    }
  }

  // Validar campos obrigatórios no cadastro
  if (!parcial) {
    for (const campo of ["nome", "preco", "duracao_minutos"]) {
      if (!(campo in dados)) {
        return { erro: `O campo ${campo} é obrigatório.` };
      }
    }
  }

  // Validar nome
  if ("nome" in dados) {
    if (
      typeof dados.nome !== "string" ||
      dados.nome.trim().length === 0 ||
      dados.nome.length > 100
    ) {
      return { erro: "Nome inválido." };
    }

    data.nome = dados.nome.trim();
  }

  // Validar descrição
  if ("descricao" in dados) {
    if (
      dados.descricao !== null &&
      typeof dados.descricao !== "string"
    ) {
      return { erro: "Descrição inválida." };
    }

    data.descricao = dados.descricao;
  }

  // Validar preço
  if ("preco" in dados) {
    const preco = dados.preco;

    if (
      typeof preco !== "number" ||
      !Number.isFinite(preco) ||
      preco < 0 ||
      preco > 99999999.99
    ) {
      return { erro: "Preço inválido." };
    }

    data.preco = preco;
  }

  // Validar duração
  if ("duracao_minutos" in dados) {
    const duracao = dados.duracao_minutos;

    if (
      typeof duracao !== "number" ||
      !Number.isInteger(duracao) ||
      duracao <= 0 ||
      duracao > 2147483647
    ) {
      return { erro: "Duração inválida." };
    }

    data.duracao_minutos = duracao;
  }

  // Validar status
  if ("ativo" in dados) {
    if (typeof dados.ativo !== "boolean") {
      return { erro: "O campo ativo deve ser booleano." };
    }

    data.ativo = dados.ativo;
  }

  // Impedir atualizações vazias
  if (parcial && Object.keys(data).length === 0) {
    return { erro: "Informe algum campo para atualizar." };
  }

  return { data: data as Dados };
}
