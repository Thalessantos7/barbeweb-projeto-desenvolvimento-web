export type NovoHorarioFuncionamento = {
  id_profissional: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fim: string;
  ativo?: boolean;
};

export type AtualizacaoHorarioFuncionamento = Omit<
  NovoHorarioFuncionamento,
  "ativo"
> & {
  ativo: boolean;
};

export type PatchHorarioFuncionamento = Partial<NovoHorarioFuncionamento>;

type Validacao<T> =
  | { valido: true; dados: T }
  | { valido: false; erro: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHoraValida(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())
  );
}

export async function lerJson(request: Request) {
  try {
    return { valido: true as const, dados: await request.json() };
  } catch {
    return { valido: false as const };
  }
}

export function validarHorarioFuncionamento(
  value: unknown,
  modo: "substituir",
): Validacao<AtualizacaoHorarioFuncionamento>;
export function validarHorarioFuncionamento(
  value: unknown,
  modo: "parcial",
): Validacao<PatchHorarioFuncionamento>;
export function validarHorarioFuncionamento(
  value: unknown,
  modo?: "criar",
): Validacao<NovoHorarioFuncionamento>;
export function validarHorarioFuncionamento(
  value: unknown,
  modo: "criar" | "substituir" | "parcial" = "criar",
): Validacao<
  | NovoHorarioFuncionamento
  | AtualizacaoHorarioFuncionamento
  | PatchHorarioFuncionamento
> {
  if (!isRecord(value)) {
    return {
      valido: false,
      erro: "O corpo da requisição deve ser um objeto JSON.",
    };
  }

  const camposPermitidos = [
    "id_profissional",
    "dia_semana",
    "hora_inicio",
    "hora_fim",
    "ativo",
  ];

  if (Object.keys(value).some((campo) => !camposPermitidos.includes(campo))) {
    return { valido: false, erro: "A requisição contém campos inválidos." };
  }

  if (modo === "parcial" && Object.keys(value).length === 0) {
    return {
      valido: false,
      erro: "Informe pelo menos um campo para atualizar.",
    };
  }

  const { id_profissional, dia_semana, hora_inicio, hora_fim, ativo } = value;

  const idProfissionalValidado =
    typeof id_profissional === "number" &&
    Number.isSafeInteger(id_profissional) &&
    id_profissional > 0
      ? id_profissional
      : undefined;

  const diaSemanaValidado =
    typeof dia_semana === "number" &&
    Number.isInteger(dia_semana) &&
    dia_semana >= 0 &&
    dia_semana <= 6
      ? dia_semana
      : undefined;

  const horaInicioValidada = isHoraValida(hora_inicio)
    ? hora_inicio.trim()
    : undefined;

  const horaFimValidada = isHoraValida(hora_fim) ? hora_fim.trim() : undefined;

  if (
    (modo !== "parcial" || "id_profissional" in value) &&
    idProfissionalValidado === undefined
  ) {
    return {
      valido: false,
      erro: "O campo id_profissional deve ser um inteiro positivo.",
    };
  }

  if (
    (modo !== "parcial" || "dia_semana" in value) &&
    diaSemanaValidado === undefined
  ) {
    return {
      valido: false,
      erro: "O campo dia_semana deve ser um inteiro entre 0 (Domingo) e 6 (Sábado).",
    };
  }

  if (
    (modo !== "parcial" || "hora_inicio" in value) &&
    horaInicioValidada === undefined
  ) {
    return {
      valido: false,
      erro: "O campo hora_inicio é obrigatório e deve estar no formato HH:MM.",
    };
  }

  if (
    (modo !== "parcial" || "hora_fim" in value) &&
    horaFimValidada === undefined
  ) {
    return {
      valido: false,
      erro: "O campo hora_fim é obrigatório e deve estar no formato HH:MM.",
    };
  }

  if (
    horaInicioValidada !== undefined &&
    horaFimValidada !== undefined &&
    horaInicioValidada >= horaFimValidada
  ) {
    return {
      valido: false,
      erro: "O campo hora_inicio deve ser anterior ao campo hora_fim.",
    };
  }

  if (modo === "substituir" && typeof ativo !== "boolean") {
    return { valido: false, erro: "O campo ativo deve ser booleano." };
  }

  if ("ativo" in value && typeof ativo !== "boolean") {
    return { valido: false, erro: "O campo ativo deve ser booleano." };
  }

  if (modo === "parcial") {
    const dados: PatchHorarioFuncionamento = {};

    if (idProfissionalValidado !== undefined) {
      dados.id_profissional = idProfissionalValidado;
    }
    if (diaSemanaValidado !== undefined) {
      dados.dia_semana = diaSemanaValidado;
    }
    if (horaInicioValidada !== undefined) {
      dados.hora_inicio = horaInicioValidada;
    }
    if (horaFimValidada !== undefined) {
      dados.hora_fim = horaFimValidada;
    }
    if (typeof ativo === "boolean") {
      dados.ativo = ativo;
    }

    return { valido: true, dados };
  }

  if (
    idProfissionalValidado === undefined ||
    diaSemanaValidado === undefined ||
    horaInicioValidada === undefined ||
    horaFimValidada === undefined
  ) {
    return {
      valido: false,
      erro: "Os dados do horário de funcionamento são inválidos.",
    };
  }

  const dados = {
    id_profissional: idProfissionalValidado,
    dia_semana: diaSemanaValidado,
    hora_inicio: horaInicioValidada,
    hora_fim: horaFimValidada,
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