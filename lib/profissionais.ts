export type NovoProfissional = {
  idUsuario: number;
  nomeProfissional: string;
  especialidade: string;
  ativo?: boolean;
};

export type AtualizacaoProfissional = Omit<NovoProfissional, "ativo"> & {
  ativo: boolean;
};

export type PatchProfissional = Partial<NovoProfissional>;

type Validacao<T> =
  | { valido: true; dados: T }
  | { valido: false; erro: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function lerJson(request: Request) {
  try {
    return { valido: true as const, dados: await request.json() };
  } catch {
    return { valido: false as const };
  }
}

export function validarProfissional(
  value: unknown,
  modo: "substituir",
): Validacao<AtualizacaoProfissional>;
export function validarProfissional(
  value: unknown,
  modo: "parcial",
): Validacao<PatchProfissional>;
export function validarProfissional(
  value: unknown,
  modo?: "criar",
): Validacao<NovoProfissional>;
export function validarProfissional(
  value: unknown,
  modo: "criar" | "substituir" | "parcial" = "criar",
): Validacao<NovoProfissional | AtualizacaoProfissional | PatchProfissional> {
  if (!isRecord(value)) {
    return { valido: false, erro: "O corpo da requisição deve ser um objeto JSON." };
  }

  const camposPermitidos = [
    "idUsuario",
    "nomeProfissional",
    "especialidade",
    "ativo",
  ];

  if (Object.keys(value).some((campo) => !camposPermitidos.includes(campo))) {
    return { valido: false, erro: "A requisição contém campos inválidos." };
  }

  if (modo === "parcial" && Object.keys(value).length === 0) {
    return { valido: false, erro: "Informe pelo menos um campo para atualizar." };
  }

  const { idUsuario, nomeProfissional, especialidade, ativo } = value;
  const idUsuarioValidado =
    typeof idUsuario === "number" &&
    Number.isSafeInteger(idUsuario) &&
    idUsuario > 0
      ? idUsuario
      : undefined;
  const nomeProfissionalValidado =
    typeof nomeProfissional === "string" && nomeProfissional.trim()
      ? nomeProfissional.trim()
      : undefined;
  const especialidadeValidada =
    typeof especialidade === "string" && especialidade.trim()
      ? especialidade.trim()
      : undefined;

  if (
    (modo !== "parcial" || "idUsuario" in value) &&
    idUsuarioValidado === undefined
  ) {
    return { valido: false, erro: "O campo idUsuario deve ser um inteiro positivo." };
  }

  if (
    (modo !== "parcial" || "nomeProfissional" in value) &&
    nomeProfissionalValidado === undefined
  ) {
    return { valido: false, erro: "O campo nomeProfissional é obrigatório." };
  }

  if (
    (modo !== "parcial" || "especialidade" in value) &&
    especialidadeValidada === undefined
  ) {
    return { valido: false, erro: "O campo especialidade é obrigatório." };
  }

  if (modo === "substituir" && typeof ativo !== "boolean") {
    return { valido: false, erro: "O campo ativo deve ser booleano." };
  }

  if ("ativo" in value && typeof ativo !== "boolean") {
    return { valido: false, erro: "O campo ativo deve ser booleano." };
  }

  if (modo === "parcial") {
    const dados: PatchProfissional = {};

    if ("idUsuario" in value) {
      if (idUsuarioValidado !== undefined) {
        dados.idUsuario = idUsuarioValidado;
      }
    }

    if ("nomeProfissional" in value) {
      if (nomeProfissionalValidado !== undefined) {
        dados.nomeProfissional = nomeProfissionalValidado;
      }
    }

    if ("especialidade" in value) {
      if (especialidadeValidada !== undefined) {
        dados.especialidade = especialidadeValidada;
      }
    }

    if (typeof ativo === "boolean") {
      dados.ativo = ativo;
    }

    return { valido: true, dados };
  }

  if (
    idUsuarioValidado === undefined ||
    nomeProfissionalValidado === undefined ||
    especialidadeValidada === undefined
  ) {
    return { valido: false, erro: "Os dados do profissional são inválidos." };
  }

  const dados = {
    idUsuario: idUsuarioValidado,
    nomeProfissional: nomeProfissionalValidado,
    especialidade: especialidadeValidada,
  };

  if (modo === "substituir") {
    if (typeof ativo === "boolean") {
      return { valido: true, dados: { ...dados, ativo } };
    }

    return { valido: false, erro: "O campo ativo deve ser booleano." };
  }

  if (typeof ativo === "boolean") {
    return { valido: true, dados: { ...dados, ativo } };
  }

  return { valido: true, dados };
}
