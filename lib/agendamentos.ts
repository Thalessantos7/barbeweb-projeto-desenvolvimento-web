import { StatusAgendamento } from "@/generated/prisma/client";

export const STATUS_AGENDAMENTO_VALIDOS = Object.values(StatusAgendamento);

export function isStatusAgendamento(valor: unknown): valor is StatusAgendamento {
  return (
    typeof valor === "string" &&
    (STATUS_AGENDAMENTO_VALIDOS as readonly string[]).includes(valor)
  );
}

export function isAgendamentoOverlapError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  if ("code" in error && error.code === "23P01") {
    return true;
  }

  const message = "message" in error ? error.message : undefined;
  const meta = "meta" in error ? error.meta : undefined;
  const databaseError =
    meta && typeof meta === "object" && "database_error" in meta
      ? meta.database_error
      : undefined;

  return (
    (typeof message === "string" &&
      message.includes("agendamento_sem_sobreposicao")) ||
    (typeof databaseError === "string" &&
      databaseError.includes("agendamento_sem_sobreposicao"))
  );
}

export function validarDataHoraISO(valor: unknown): Date | null {
  if (typeof valor !== "string") return null;
  const isoRegex =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/;
  const partes = isoRegex.exec(valor);
  if (!partes) return null;

  const [, anoTexto, mesTexto, diaTexto, horaTexto, minutoTexto, segundoTexto, , fuso, , fusoHoraTexto, fusoMinutoTexto] =
    partes;
  const ano = Number(anoTexto);
  const mes = Number(mesTexto);
  const dia = Number(diaTexto);
  const hora = Number(horaTexto);
  const minuto = Number(minutoTexto);
  const segundo = Number(segundoTexto);
  const diasNoMes = [
    31,
    ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  if (
    mes < 1 ||
    mes > 12 ||
    dia < 1 ||
    dia > diasNoMes[mes - 1] ||
    hora > 23 ||
    minuto > 59 ||
    segundo > 59
  ) {
    return null;
  }

  if (fuso !== "Z") {
    const fusoHora = Number(fusoHoraTexto);
    const fusoMinuto = Number(fusoMinutoTexto);

    if (
      fusoHora > 14 ||
      fusoMinuto > 59 ||
      (fusoHora === 14 && fusoMinuto !== 0)
    ) {
      return null;
    }
  }

  const date = new Date(valor);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export type AgendamentoInput = {
  id_cliente?: number;
  id_profissional?: number;
  id_servico?: bigint;
  inicio?: Date;
  fim?: Date;
  status?: StatusAgendamento;
  valor_cobrado?: number;
};

export type AgendamentoCreateInput = {
  id_cliente: number;
  id_profissional: number;
  id_servico: bigint;
  inicio: Date;
  fim: Date;
  status?: StatusAgendamento;
  valor_cobrado: number;
};

type ResultadoCriacaoAgendamento = {
  data?: AgendamentoCreateInput;
  erro?: string;
};

type ResultadoAtualizacaoAgendamento = {
  data?: AgendamentoInput;
  erro?: string;
};

export function validarAgendamento(body: unknown): ResultadoCriacaoAgendamento;

export function validarAgendamento(
  body: unknown,
  parcial: true
): ResultadoAtualizacaoAgendamento;

export function validarAgendamento(
  body: unknown,
  parcial: false
): ResultadoCriacaoAgendamento;

export function validarAgendamento(
  body: unknown,
  parcial: boolean
): ResultadoCriacaoAgendamento | ResultadoAtualizacaoAgendamento;

export function validarAgendamento(
  body: unknown,
  parcial = false
): ResultadoCriacaoAgendamento | ResultadoAtualizacaoAgendamento {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return { erro: "O corpo da requisição deve ser um objeto." };
  }

  const dados = body as Record<string, unknown>;

  const permitidos = [
    "id_cliente",
    "id_profissional",
    "id_servico",
    "inicio",
    "fim",
    "status",
    "valor_cobrado",
  ];

  if (Object.keys(dados).some((campo) => !permitidos.includes(campo))) {
    return { erro: "A requisição contém campos inválidos." };
  }

  if (!parcial) {
    for (const campo of ["id_cliente", "id_profissional", "id_servico", "inicio", "fim", "valor_cobrado"]) {
      if (!(campo in dados)) {
        return { erro: `O campo ${campo} é obrigatório.` };
      }
    }
  }

  const data: AgendamentoInput = {};

  if ("id_cliente" in dados) {
    const idCliente = dados.id_cliente;
    if (
      typeof idCliente !== "number" ||
      !Number.isSafeInteger(idCliente) ||
      idCliente <= 0
    ) {
      return { erro: "O campo id_cliente deve ser um número inteiro positivo." };
    }
    data.id_cliente = idCliente;
  }

  if ("id_profissional" in dados) {
    const idProfissional = dados.id_profissional;
    if (
      typeof idProfissional !== "number" ||
      !Number.isSafeInteger(idProfissional) ||
      idProfissional <= 0
    ) {
      return { erro: "O campo id_profissional deve ser um número inteiro positivo." };
    }
    data.id_profissional = idProfissional;
  }

  if ("id_servico" in dados) {
    const idServicoRaw = dados.id_servico;
    let servicoBigInt: bigint;

    if (typeof idServicoRaw === "number" && Number.isSafeInteger(idServicoRaw) && idServicoRaw > 0) {
      servicoBigInt = BigInt(idServicoRaw);
    } else if (typeof idServicoRaw === "string" && /^[1-9]\d*$/.test(idServicoRaw)) {
      servicoBigInt = BigInt(idServicoRaw);
    } else {
      return { erro: "O campo id_servico deve ser um número inteiro positivo ou uma string numérica válida." };
    }

    if (servicoBigInt > BigInt("9223372036854775807")) {
      return { erro: "O campo id_servico está fora do intervalo permitido." };
    }

    data.id_servico = servicoBigInt;
  }

  if ("inicio" in dados) {
    const inicioDate = validarDataHoraISO(dados.inicio);
    if (!inicioDate) {
      return { erro: "O campo inicio deve ser uma data/hora ISO 8601 válida." };
    }
    data.inicio = inicioDate;
  }

  if ("fim" in dados) {
    const fimDate = validarDataHoraISO(dados.fim);
    if (!fimDate) {
      return { erro: "O campo fim deve ser uma data/hora ISO 8601 válida." };
    }
    data.fim = fimDate;
  }

  if (data.inicio && data.fim) {
    if (data.fim.getTime() <= data.inicio.getTime()) {
      return { erro: "A data/hora de fim deve ser posterior à data/hora de início." };
    }
  }

  if ("status" in dados) {
    const statusVal = dados.status;
    if (!isStatusAgendamento(statusVal)) {
      return { erro: "O status informado é inválido." };
    }
    data.status = statusVal;
  }

  if ("valor_cobrado" in dados) {
    const valRaw = dados.valor_cobrado;
    if (
      typeof valRaw !== "number" ||
      !Number.isFinite(valRaw) ||
      valRaw < 0 ||
      valRaw > 99999999.99
    ) {
      return { erro: "O valor cobrado deve ser um número entre 0 e 99999999.99." };
    }
    data.valor_cobrado = valRaw;
  }

  if (parcial && Object.keys(data).length === 0) {
    return { erro: "Informe pelo menos um campo para atualizar." };
  }

  if (parcial) {
    return { data };
  }

  return {
    data: data as AgendamentoCreateInput,
  };
}

export function serializarAgendamento<T extends { id_servico: bigint }>(agendamento: T) {
  return {
    ...agendamento,
    id_servico: agendamento.id_servico.toString(),
  };
}
