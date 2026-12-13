import { useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  login as loginService,
  MSG_ACESSO_NEGADO,
  USUARIOS_COLLECTION,
  normalizarEmail,
  validarAcessoUsuario,
} from "../services/authService";

interface AuthState {
  user: User | null;
  dadosUsuario: Record<string, unknown> | null;
  loading: boolean;
  erro: string | null;
  login: (email: string, senha: string) => Promise<User>;
  logout: () => Promise<void>;
}

/**
 * Hook de autenticação do SPA.
 * A cada mudança de estado (login, reload, troca de aba), revalida o documento
 * em "usuarios/{emailNormalizado}". Se as regras de acesso falharem,
 * executa signOut e trata o usuário como não autenticado.
 */
export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [dadosUsuario, setDadosUsuario] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser || !firebaseUser.email) {
        setUser(null);
        setDadosUsuario(null);
        setErro(null);
        setLoading(false);
        return;
      }

      const emailNorm = normalizarEmail(firebaseUser.email);

      try {
        const snap = await getDoc(doc(db, USUARIOS_COLLECTION, emailNorm));

        if (!snap.exists() || !validarAcessoUsuario(snap.data())) {
          await firebaseSignOut(auth);
          setUser(null);
          setDadosUsuario(null);
          setErro(MSG_ACESSO_NEGADO);
          setLoading(false);
          return;
        }

        setUser(firebaseUser);
        setDadosUsuario(snap.data() as Record<string, unknown>);
        setErro(null);
      } catch (e) {
        console.error("Falha ao validar documento do usuário:", e);
        await firebaseSignOut(auth).catch(() => {});
        setUser(null);
        setDadosUsuario(null);
        setErro(MSG_ACESSO_NEGADO);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, senha: string) => {
    setErro(null);
    return loginService(email, senha);
  }, []);

  const logout = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  return { user, dadosUsuario, loading, erro, login, logout };
}
