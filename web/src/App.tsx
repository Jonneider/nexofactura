import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/store/auth'
import Layout from '@/components/Layout'
import { Spinner, ToastHost } from '@/components/ui'

const Login = lazy(() => import('@/pages/Login'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Invoices = lazy(() => import('@/pages/Invoices'))
const InvoiceEditor = lazy(() => import('@/pages/InvoiceEditor'))
const InvoiceDetail = lazy(() => import('@/pages/InvoiceDetail'))
const Clients = lazy(() => import('@/pages/Clients'))
const Products = lazy(() => import('@/pages/Products'))

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <Spinner />
    </div>
  )
}

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const { user, loading } = useAuth()

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            !loading && user ? (
              <Navigate to="/" replace />
            ) : (
              <Suspense fallback={<FullScreenSpinner />}>
                <Login />
              </Suspense>
            )
          }
        />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="facturas" element={<Invoices />} />
          <Route path="facturas/nueva" element={<InvoiceEditor />} />
          <Route path="facturas/:id" element={<InvoiceDetail />} />
          <Route path="facturas/:id/editar" element={<InvoiceEditor />} />
          <Route path="clientes" element={<Clients />} />
          <Route path="productos" element={<Products />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
    </>
  )
}
