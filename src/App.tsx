import { Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import LoadingFallback from "./components/LoadingFallback";
import Login from "./pages/Login";
import PlaceholderPage from "./pages/PlaceholderPage";
import { ToastProvider } from "./components/Toast";

const Home = lazy(() => import("./pages/Home"));
const TemasPage = lazy(() => import("./components/TemasPage"));

function rotaProtegida(element: ReactNode) {
  return (
    <PrivateRoute>
      <Suspense fallback={<LoadingFallback />}>{element}</Suspense>
    </PrivateRoute>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={rotaProtegida(<Home />)} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/temas" element={rotaProtegida(<TemasPage />)} />
          <Route path="/eventos" element={rotaProtegida(<PlaceholderPage titulo="Eventos" />)} />
          <Route path="/territorios" element={rotaProtegida(<PlaceholderPage titulo="Territórios" />)} />
          <Route path="/designacoes" element={rotaProtegida(<PlaceholderPage titulo="Designações" />)} />
          <Route path="/anuncios" element={rotaProtegida(<PlaceholderPage titulo="Anúncios" />)} />
          <Route path="/grupos" element={rotaProtegida(<PlaceholderPage titulo="Grupos de Serviço" />)} />
          <Route path="/congregacao" element={rotaProtegida(<PlaceholderPage titulo="Congregação" />)} />
          <Route path="/reunioes" element={rotaProtegida(<PlaceholderPage titulo="Reuniões" />)} />
          <Route path="/secretario" element={rotaProtegida(<PlaceholderPage titulo="Secretário" />)} />
          <Route path="/administracao" element={rotaProtegida(<PlaceholderPage titulo="Administração" />)} />
          <Route path="/perfil" element={rotaProtegida(<PlaceholderPage titulo="Meu Perfil" />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
