import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import type { Role, UserProfile } from "../services/authService";

export type { Role };

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: Role | null;
  loading: boolean;
  accountDisabled: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountDisabled, setAccountDisabled] = useState(false);
  const unsubDocRef = useRef<(() => void) | null>(null);
  const missingDocTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const signingOutRef = useRef(false);

  const clearMissingDocTimer = () => {
    if (missingDocTimerRef.current) {
      clearTimeout(missingDocTimerRef.current);
      missingDocTimerRef.current = null;
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      unsubDocRef.current?.();
      unsubDocRef.current = null;
      clearMissingDocTimer();

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      setLoading(true);

      unsubDocRef.current = onSnapshot(
        doc(db, "users", firebaseUser.uid),
        async (snap) => {
          if (!snap.exists()) {
            setProfile(null);
            setRole(null);
            // O documento pode estar sendo criado neste instante
            // (cadastro ou primeiro login com Google). Aguarda uma
            // breve janela antes de considerar o perfil inexistente.
            clearMissingDocTimer();
            missingDocTimerRef.current = setTimeout(() => setLoading(false), 2000);
            return;
          }

          clearMissingDocTimer();

          const data = snap.data() as Omit<UserProfile, "uid">;

          if (data.ativo === false && !signingOutRef.current) {
            signingOutRef.current = true;
            setAccountDisabled(true);
            await firebaseSignOut(auth);
            signingOutRef.current = false;
            return;
          }

          const userProfile: UserProfile = { uid: snap.id, ...data };
          setProfile(userProfile);
          setRole(userProfile.role ?? null);
          setLoading(false);
        },
        () => {
          clearMissingDocTimer();
          setProfile(null);
          setRole(null);
          setLoading(false);
        },
      );
    });

    return () => {
      unsubscribeAuth();
      unsubDocRef.current?.();
      clearMissingDocTimer();
    };
  }, []);

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, role, loading, accountDisabled, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
