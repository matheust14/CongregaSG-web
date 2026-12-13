import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import LoadingFallback from "./components/LoadingFallback";
import Login from "./pages/Login";
import { ToastProvider } from "./components/Toast";

const Home = lazy(() => import("./pages/Home"));
const TemasPage = lazy(() => import("./components/TemasPage"));

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/home"
            element={
              <PrivateRoute>
                <Suspense fallback={<LoadingFallback />}>
                  <Home />
                </Suspense>
              </PrivateRoute>
            }
          />
          <Route
            path="/temas"
            element={
              <PrivateRoute>
                <Suspense fallback={<LoadingFallback />}>
                  <TemasPage />
                </Suspense>
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
