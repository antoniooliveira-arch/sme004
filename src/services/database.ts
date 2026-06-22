import type { AlunoFalta, FicaiRecord, Observacao } from "../types/aluno";
import { supabase } from "./supabase";

function mapRowToAlunoFalta(row: Record<string, unknown>): AlunoFalta {
  return {
    id: row.id as string,
    escola: row.escola as string,
    escolaId: row.escola_id as string,
    mes_ano: row.mes_ano as string,
    dias_falta: row.dias_falta as string,
    nome_aluno: row.nome_aluno as string,
    turma: row.turma as string,
    responsavel: row.responsavel as string,
    celular: row.celular as string,
    possui_ficai: row.possui_ficai as boolean,
    created_at: row.created_at as string,
  };
}

function mapAlunoFaltaToRow(record: AlunoFalta) {
  return {
    id: record.id,
    escola: record.escola,
    escola_id: record.escolaId,
    mes_ano: record.mes_ano,
    dias_falta: record.dias_falta,
    nome_aluno: record.nome_aluno,
    turma: record.turma,
    responsavel: record.responsavel,
    celular: record.celular,
    possui_ficai: record.possui_ficai,
    created_at: record.created_at,
  };
}

function mapRowToFicai(row: Record<string, unknown>): FicaiRecord {
  return {
    id: row.id as string,
    aluno_id: row.aluno_id as string,
    nome_aluno: row.nome_aluno as string,
    serie: row.serie as string,
    data_ficai: row.data_ficai as string,
    motivo_ficai: row.motivo_ficai as string,
    created_at: row.created_at as string,
  };
}

export async function loadRecords(): Promise<AlunoFalta[]> {
  if (!supabase) return [];

  const { data: rows, error } = await supabase
    .from("alunos_faltas")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !rows) {
    console.error("Erro ao carregar registros:", error);
    return [];
  }

  const records: AlunoFalta[] = rows.map(mapRowToAlunoFalta);

  const ficaiRecords = records.filter((r) => r.possui_ficai);
  if (ficaiRecords.length > 0) {
    const { data: ficaiRows } = await supabase
      .from("ficai")
      .select("*")
      .in("aluno_id", ficaiRecords.map((r) => r.id));

    if (ficaiRows) {
      for (const record of records) {
        const ficaiRow = ficaiRows.find((f: Record<string, unknown>) => f.aluno_id === record.id);
        if (ficaiRow) {
          record.ficai = mapRowToFicai(ficaiRow);
        }
      }
    }
  }

  return records;
}

export async function saveRecord(record: AlunoFalta): Promise<void> {
  if (!supabase) return;

  const row = mapAlunoFaltaToRow(record);

  const { error } = await supabase.from("alunos_faltas").upsert(row, { onConflict: "id" });

  if (error) {
    console.error("Erro ao salvar registro:", error);
    return;
  }

  if (record.possui_ficai && record.ficai) {
    const ficaiRow = {
      id: record.ficai.id,
      aluno_id: record.id,
      nome_aluno: record.ficai.nome_aluno,
      serie: record.ficai.serie,
      data_ficai: record.ficai.data_ficai,
      motivo_ficai: record.ficai.motivo_ficai,
      created_at: record.ficai.created_at,
    };

    const { error: ficaiError } = await supabase.from("ficai").upsert(ficaiRow, { onConflict: "id" });

    if (ficaiError) {
      console.error("Erro ao salvar FICAI:", ficaiError);
    }
  } else {
    await supabase.from("ficai").delete().eq("aluno_id", record.id);
  }
}

export async function loadObservacoes(): Promise<Observacao[]> {
  if (!supabase) return [];

  const { data: rows, error } = await supabase
    .from("observacoes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !rows) {
    console.error("Erro ao carregar observações:", error);
    return [];
  }

  return rows.map((row: Record<string, unknown>) => ({
    id: row.id as string,
    aluno_id: row.aluno_id as string,
    observacao: row.observacao as string,
    administrador: row.administrador as string,
    created_at: row.created_at as string,
  }));
}

export async function addObservacao(obs: Observacao): Promise<void> {
  if (!supabase) return;

  const { error } = await supabase.from("observacoes").insert({
    id: obs.id,
    aluno_id: obs.aluno_id,
    observacao: obs.observacao,
    administrador: obs.administrador,
    created_at: obs.created_at,
  });

  if (error) {
    console.error("Erro ao adicionar observação:", error);
  }
}
