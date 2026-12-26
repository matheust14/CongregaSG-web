import { Suspense, lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import LoadingFallback from "./components/LoadingFallback";
import OfflineBanner from "./components/OfflineBanner";
import BottomNav from "./components/home/BottomNav";
import Login from "./pages/Login";
import { ToastProvider, useToast } from "./components/Toast";

const Home = lazy(() => import("./pages/Home"));
const TemasDiscursosPage = lazy(
  () => import("./components/TemasDiscursosPage"),
);
const ConfiguracoesPage = lazy(() => import("./pages/ConfiguracoesPage"));
const ConfiguracoesCongregacaoPage = lazy(
  () => import("./pages/ConfiguracoesCongregacaoPage"),
);
const OradoresLocaisPage = lazy(() => import("./pages/OradoresLocaisPage"));
const OradoresVisitantesPage = lazy(
  () => import("./pages/OradoresVisitantesPage"),
);
const ProgramacaoDiscursoPage = lazy(
  () => import("./pages/ProgramacaoDiscursoPage"),
);
const ControleDiscursosPage = lazy(
  () => import("./pages/ControleDiscursosPage"),
);
const ProgramacaoIntercambioPage = lazy(
  () => import("./pages/ProgramacaoIntercambioPage"),
);

function rotaProtegida(element: ReactNode) {
  return (
    <PrivateRoute>
      <Suspense fallback={<LoadingFallback />}>{element}</Suspense>
      <BottomNav />
      <div aria-hidden="true" className="h-24" />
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
            path="/arranjo-oradores/oradores"
            element={rotaProtegida(<OradoresLocaisPage />)}
          />
          <Route
            path="/arranjo-oradores/visitantes"
            element={rotaProtegida(<OradoresVisitantesPage />)}
          />
          <Route
            path="/arranjo-oradores/designacao"
            element={rotaProtegida(<ProgramacaoDiscursoPage />)}
          />
          <Route
            path="/arranjo-oradores/controle-discursos"
            element={rotaProtegida(<ControleDiscursosPage />)}
          />
          <Route
            path="/arranjo-oradores/intercambio"
            element={rotaProtegida(<ProgramacaoIntercambioPage />)}
          />
          <Route
            path="/configuracoes"
            element={rotaProtegida(<ConfiguracoesPage />)}
          />
          <Route
            path="/configuracoes/congregacao"
            element={rotaProtegida(<ConfiguracoesCongregacaoPage />)}
          />
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
