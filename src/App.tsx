import { Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import LoadingFallback from "./components/LoadingFallback";
import Login from "./pages/Login";
import { ToastProvider } from "./components/Toast";

const Home = lazy(() => import("./pages/Home"));
const TemasDiscursosPage = lazy(
  () => import("./components/TemasDiscursosPage"),
);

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
          <Route
            path="/arranjo-oradores/temas"
            element={rotaProtegida(<TemasDiscursosPage />)}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
