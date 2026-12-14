import { Suspense, lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import LoadingFallback from "./components/LoadingFallback";
import OfflineBanner from "./components/OfflineBanner";
import AppShell from "./components/layout/AppShell";
import Login from "./pages/Login";
import { ToastProvider, useToast } from "./components/Toast";

const Home = lazy(() => import("./pages/Home"));
const TemasDiscursosPage = lazy(
  () => import("./components/TemasDiscursosPage"),
);
const DiagnosticoPage = lazy(() => import("./pages/DiagnosticoPage"));

function rotaProtegida(element: ReactNode) {
  return (
    <PrivateRoute>
      <AppShell>
        <Suspense fallback={<LoadingFallback />}>{element}</Suspense>
      </AppShell>
    </PrivateRoute>
  );
}

function PaginaNaoEncontrada() {
  const { toast } = useToast();
  useEffect(() => {
    toast("info", "Página não encontrada.");
  }, [toast]);
  return <Navigate to="/" replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <OfflineBanner />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={rotaProtegida(<Home />)} />
          <Route
            path="/arranjo-oradores/temas"
            element={rotaProtegida(<TemasDiscursosPage />)}
          />
          <Route
            path="/diagnostico"
            element={rotaProtegida(<DiagnosticoPage />)}
          />
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
