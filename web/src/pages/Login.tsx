import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { ArrowRight, BarChart3, CheckCircle2, ReceiptText, ShieldCheck } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { useAuth } from '@/store/auth'
import { Field, Spinner } from '@/components/ui'

const loginSchema = z.object({
  email: z.email('Escribe un correo válido'),
  password: z.string().min(1, 'Escribe tu contraseña'),
})

const registerSchema = z.object({
  name: z.string().min(2, 'Escribe tu nombre'),
  email: z.email('Escribe un correo válido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
})

type LoginValues = z.infer<typeof loginSchema>
type RegisterValues = z.infer<typeof registerSchema>

const features = [
  { icon: ReceiptText, text: 'Facturas con numeración secuencial y PDF' },
  { icon: BarChart3, text: 'Indicadores de ventas y cartera por cobrar' },
  { icon: ShieldCheck, text: 'Validación en el servidor y trazabilidad de estados' },
]

export default function Login() {
  const { login, register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onLogin = async (values: LoginValues) => {
    setError('')
    setSubmitting(true)
    try {
      await login(values.email, values.password)
      navigate('/', { replace: true })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo iniciar sesión.')
    } finally {
      setSubmitting(false)
    }
  }

  const onRegister = async (values: RegisterValues) => {
    setError('')
    setSubmitting(true)
    try {
      await registerUser(values)
      navigate('/', { replace: true })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo crear la cuenta.')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = () => {
    loginForm.setValue('email', 'admin@nexofactura.app')
    loginForm.setValue('password', 'demo1234')
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy p-10 text-white lg:flex">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-xl shadow-teal-900/40">
            <ReceiptText className="size-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">NexoFactura</p>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Facturación simple</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Emite facturas claras y cobra a tiempo.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Clientes, productos, facturas y métricas en un solo lugar. Sin hojas de cálculo ni
            numeración manual.
          </p>
          <ul className="mt-8 space-y-3">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <li key={feature.text} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-teal-300">
                    <Icon className="size-4" />
                  </span>
                  {feature.text}
                </li>
              )
            })}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Proyecto de portafolio de Jonneider Almeida · Fastify · SQLite · React 19
        </p>
      </div>

      <div className="flex items-center justify-center bg-surface px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
              <ReceiptText className="size-5" />
            </div>
            <p className="text-lg font-bold text-ink">NexoFactura</p>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-ink">
            {mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login'
              ? 'Accede al panel de facturación.'
              : 'Configura tu espacio en menos de un minuto.'}
          </p>

          {api.isDemo ? (
            <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-3 text-xs text-teal-900">
              <p className="font-semibold">Demostración con datos ficticios</p>
              <p className="mt-1 leading-relaxed">
                Usa <span className="font-mono">admin@nexofactura.app</span> y{' '}
                <span className="font-mono">demo1234</span>.
              </p>
              <button
                type="button"
                onClick={fillDemo}
                className="mt-2 inline-flex items-center gap-1 font-semibold text-brand hover:underline"
              >
                Rellenar credenciales <ArrowRight className="size-3" />
              </button>
            </div>
          ) : null}

          {error ? (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          {mode === 'login' ? (
            <form className="mt-5 space-y-4" onSubmit={loginForm.handleSubmit(onLogin)}>
              <Field label="Correo" required error={loginForm.formState.errors.email?.message} htmlFor="login-email">
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className="input"
                  placeholder="tu@correo.com"
                  {...loginForm.register('email')}
                />
              </Field>
              <Field
                label="Contraseña"
                required
                error={loginForm.formState.errors.password?.message}
                htmlFor="login-password"
              >
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  className="input"
                  placeholder="••••••••"
                  {...loginForm.register('password')}
                />
              </Field>
              <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                {submitting ? <Spinner className="size-4 border-white/40 border-t-white" /> : null}
                Entrar al panel
              </button>
            </form>
          ) : (
            <form className="mt-5 space-y-4" onSubmit={registerForm.handleSubmit(onRegister)}>
              <Field label="Nombre" required error={registerForm.formState.errors.name?.message} htmlFor="reg-name">
                <input
                  id="reg-name"
                  className="input"
                  placeholder="Nombre y apellido"
                  {...registerForm.register('name')}
                />
              </Field>
              <Field label="Correo" required error={registerForm.formState.errors.email?.message} htmlFor="reg-email">
                <input
                  id="reg-email"
                  type="email"
                  className="input"
                  placeholder="tu@correo.com"
                  {...registerForm.register('email')}
                />
              </Field>
              <Field
                label="Contraseña"
                required
                hint="Al menos 8 caracteres."
                error={registerForm.formState.errors.password?.message}
                htmlFor="reg-password"
              >
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  placeholder="••••••••"
                  {...registerForm.register('password')}
                />
              </Field>
              <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                {submitting ? <Spinner className="size-4 border-white/40 border-t-white" /> : null}
                Crear cuenta
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm text-muted">
            {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
            <button
              type="button"
              className="font-semibold text-brand hover:underline"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login')
                setError('')
              }}
            >
              {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
            </button>
          </p>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[0.7rem] text-slate-400">
            <CheckCircle2 className="size-3.5" />
            Datos cifrados en tránsito · Contraseñas con scrypt
          </div>
        </div>
      </div>
    </div>
  )
}
