import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../contexts/AuthContext";
import {
  listUsers,
  setUserAtivo,
  translateAuthError,
  updateUserRole,
  type Role,
  type UserProfile,
} from "../services/authService";

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrador",
  membro: "Membro",
};

export default function Admin() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingUid, setSavingUid] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await listUsers());
    } catch (err) {
      setError(translateAuthError(err) ?? "Erro ao carregar usuários.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRoleChange = async (uid: string, role: Role) => {
    const previous = users;
    setUsers((list) => list.map((u) => (u.uid === uid ? { ...u, role } : u)));
    setSavingUid(uid);
    try {
      await updateUserRole(uid, role);
    } catch (err) {
      setUsers(previous);
      setError(translateAuthError(err) ?? "Erro ao atualizar perfil.");
    } finally {
      setSavingUid(null);
    }
  };

  const handleToggleAtivo = async (user: UserProfile) => {
    const novoAtivo = !user.ativo;
    const previous = users;
    setUsers((list) => list.map((u) => (u.uid === user.uid ? { ...u, ativo: novoAtivo } : u)));
    setSavingUid(user.uid);
    try {
      await setUserAtivo(user.uid, novoAtivo);
    } catch (err) {
      setUsers(previous);
      setError(translateAuthError(err) ?? "Erro ao atualizar status.");
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <AppLayout>
      <div className="rounded-3xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Painel do administrador</h1>
        <p className="mt-1 text-sm text-slate-600">
          Gerencie os perfis e o status de acesso dos usuários.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Carregando usuários...</p>
        ) : users.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">Nenhum usuário cadastrado.</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-3 pr-4 font-medium">Nome</th>
                  <th className="pb-3 pr-4 font-medium">E-mail</th>
                  <th className="pb-3 pr-4 font-medium">Perfil</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.uid === profile?.uid;
                  const disabled = isSelf || savingUid === u.uid;
                  return (
                    <tr key={u.uid} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {u.nome}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            (você)
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.role}
                          disabled={disabled}
                          onChange={(e) => void handleRoleChange(u.uid, e.target.value as Role)}
                          className="h-10 rounded-xl border border-field-border bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 disabled:opacity-50"
                          title={isSelf ? "Você não pode alterar seu próprio perfil" : undefined}
                        >
                          <option value="membro">{ROLE_LABEL.membro}</option>
                          <option value="admin">{ROLE_LABEL.admin}</option>
                        </select>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => void handleToggleAtivo(u)}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                            u.ativo
                              ? "bg-green-50 text-green-700 hover:bg-green-100"
                              : "bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                          title={
                            isSelf
                              ? "Você não pode alterar seu próprio status"
                              : u.ativo
                                ? "Clique para desativar"
                                : "Clique para ativar"
                          }
                        >
                          {u.ativo ? "Ativo" : "Desativado"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
