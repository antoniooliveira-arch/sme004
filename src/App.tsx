import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import Login from "./pages/Login";
import DashboardAdmin from "./pages/DashboardAdmin";
import DashboardEscola from "./pages/DashboardEscola";
import NovaFalta from "./pages/NovaFalta";
import Relatorios from "./pages/Relatorios";
import Sidebar, { type AppView } from "./components/Sidebar";
import {
  authenticate,
  getStoredUsers,
  resetUserPassword,
} from "./services/auth";
import {
  addObservacao as dbAddObservacao,
  loadObservacoes as dbLoadObservacoes,
  loadRecords as dbLoadRecords,
  saveRecord as dbSaveRecord,
} from "./services/database";
import type { AlunoFalta, Observacao } from "./types/aluno";
import type { AuthUsers, SessionUser } from "./types/escola";

const RECORDS_KEY = "controle_faltas_registros";
const OBS_KEY = "controle_faltas_observacoes";
const SESSION_KEY = "controle_faltas_sessao";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export default function App() {
  const [users, setUsers] = useState<AuthUsers>(() => getStoredUsers());
  const [session, setSession] = useState<SessionUser | null>(() =>
    readStorage<SessionUser | null>(SESSION_KEY, null),
  );
  const [view, setView] = useState<AppView>("dashboard");
  const [records, setRecords] = useState<AlunoFalta[]>(() => readStorage(RECORDS_KEY, []));
  const [observacoes, setObservacoes] = useState<Observacao[]>(() => readStorage(OBS_KEY, []));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dbLoadRecords(), dbLoadObservacoes()]).then(([dbRecords, dbObs]) => {
      if (dbRecords.length > 0) {
        setRecords(dbRecords);
        writeStorage(RECORDS_KEY, dbRecords);
      }
      if (dbObs.length > 0) {
        setObservacoes(dbObs);
        writeStorage(OBS_KEY, dbObs);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => writeStorage(RECORDS_KEY, records), [records]);
  useEffect(() => writeStorage(OBS_KEY, observacoes), [observacoes]);
  useEffect(() => {
    if (session) writeStorage(SESSION_KEY, session);
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);

  const visibleRecords = useMemo(() => {
    if (!session || session.role === "admin") return records;
    return records.filter((record) => record.escolaId === session.escolaId);
  }, [records, session]);

  const editingRecord = useMemo(
    () => records.find((record) => record.id === editingId) ?? null,
    [records, editingId],
  );

  const handleLogin = (escolaId: string, usuario: string, senha: string) => {
    const result = authenticate(escolaId, usuario, senha);
    if (!result.ok) return result.message;

    setUsers(getStoredUsers());
    setSession(result.session);
    setView("dashboard");
    setEditingId(null);
    return null;
  };

  const handleLogout = () => {
    setSession(null);
    setView("dashboard");
    setEditingId(null);
  };

  const handleResetPassword = (target: "admin" | string) => {
    resetUserPassword(target);
    setUsers(getStoredUsers());
  };

  const handleSaveRecord = (payload: AlunoFalta) => {
    dbSaveRecord(payload);
    setRecords((current) => {
      const exists = current.some((record) => record.id === payload.id);
      if (exists) return current.map((record) => (record.id === payload.id ? payload : record));
      return [payload, ...current];
    });
    setEditingId(null);
    setView("dashboard");
  };

  const handleEditRecord = (id: string) => {
    setEditingId(id);
    setView("nova-falta");
  };

  const handleAddObservation = (alunoId: string, observacao: string) => {
    if (!session || session.role !== "admin" || !observacao.trim()) return;
    const newObs: Observacao = {
      id: crypto.randomUUID(),
      aluno_id: alunoId,
      observacao: observacao.trim(),
      administrador: session.usuario,
      created_at: new Date().toISOString(),
    };
    dbAddObservacao(newObs);
    setObservacoes((current) => [newObs, ...current]);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f5ef]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
          <p className="text-slate-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Login onLogin={handleLogin} />;
  }



  return (
    <div className="min-h-screen bg-[#f7f5ef] text-slate-950">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <motion.div
          className="absolute -left-32 top-16 h-96 w-96 rounded-full bg-emerald-200/60 blur-3xl"
          animate={{ x: [0, 45, 0], y: [0, 25, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-24 bottom-20 h-96 w-96 rounded-full bg-amber-200/70 blur-3xl"
          animate={{ x: [0, -35, 0], y: [0, -30, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <Header session={session} onLogout={handleLogout} />
      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        <Sidebar
          currentView={view}
          onChangeView={(nextView) => {
            setView(nextView);
            if (nextView !== "nova-falta") setEditingId(null);
          }}
          role={session.role}
        />

        <main className="min-w-0 flex-1">
          <MobileNav
            currentView={view}
            onChangeView={(nextView) => {
              setView(nextView);
              if (nextView !== "nova-falta") setEditingId(null);
            }}
            role={session.role}
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={`${view}-${editingId ?? "new"}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {view === "dashboard" && session.role === "admin" ? (
                <DashboardAdmin
                  records={records}
                  observacoes={observacoes}
                  escolas={users.escolas}
                  users={users}
                  onAddObservation={handleAddObservation}
                  onResetPassword={handleResetPassword}
                  onEditRecord={handleEditRecord}
                />
              ) : null}

              {view === "dashboard" && session.role === "escola" ? (
                <DashboardEscola
                  records={visibleRecords}
                  observacoes={observacoes}
                  onEditRecord={handleEditRecord}
                />
              ) : null}

              {view === "nova-falta" ? (
                <NovaFalta
                  session={session}
                  editingRecord={editingRecord}
                  onCancel={() => {
                    setEditingId(null);
                    setView("dashboard");
                  }}
                  onSave={handleSaveRecord}
                />
              ) : null}

              {view === "relatorios" ? (
                <Relatorios
                  records={visibleRecords}
                  escolas={users.escolas}
                  isAdmin={session.role === "admin"}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

type MobileNavProps = {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
  role: SessionUser["role"];
};

function MobileNav({ currentView, onChangeView, role }: MobileNavProps) {
  const items: AppView[] = role === "admin" ? ["dashboard", "relatorios"] : ["dashboard", "nova-falta", "relatorios"];
  const labels: Record<AppView, string> = {
    dashboard: "Dashboard",
    "nova-falta": "Lançar",
    relatorios: "Relatórios",
  };

  return (
    <div className="mb-5 grid gap-2 rounded-2xl bg-white/70 p-2 lg:hidden">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChangeView(item)}
          className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
            currentView === item ? "bg-emerald-700 text-white" : "text-slate-700 hover:bg-white"
          }`}
        >
          {labels[item]}
        </button>
      ))}
    </div>
  );
}

