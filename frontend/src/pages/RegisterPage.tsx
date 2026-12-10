import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Globe } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { useApp } from '../context/AppContext'
import { slugifyName } from '../utils/date'

export function RegisterPage() {
  const { register } = useApp()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const previewSlug = slugifyName(name || 'dmitry-volkov')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim() || !name.trim() || !specialization.trim()) {
      setError('Заполните все обязательные поля для создания страницы мастера')
      return
    }
    if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await register({ email, password, name, specialization })
      navigate('/dashboard/schedule')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать аккаунт')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-[460px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <BrandLogo />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-zinc-900">
            Регистрация мастера
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Создайте аккаунт и получите персональную ссылку для онлайн-записи клиентов
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-7 shadow-xs">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-zinc-700">
                Имя и фамилия
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
                placeholder="Например, Дмитрий Волков"
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <label htmlFor="reg-spec" className="block text-sm font-medium text-zinc-700">
                Специализация
              </label>
              <input
                id="reg-spec"
                type="text"
                value={specialization}
                onChange={(e) => {
                  setSpecialization(e.target.value)
                  setError('')
                }}
                placeholder="Например, Барбер · Мужские стрижки и борода"
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-zinc-700">
                  Электронная почта
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setError('')
                  }}
                  placeholder="dmitry@bookflow.ru"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-zinc-700">
                  Пароль
                </label>
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Минимум 6 символов"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                <Globe className="h-3.5 w-3.5 text-emerald-600" />
                <span>Адрес вашей публичной страницы</span>
              </div>
              <div className="mt-1 font-mono text-xs text-zinc-800">
                {window.location.host}/m/<span className="font-semibold text-emerald-700">{previewSlug}</span>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <span>{submitting ? 'Создание...' : 'Создать аккаунт мастера'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-zinc-100 pt-4 text-center text-sm text-zinc-500">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="font-medium text-emerald-700 hover:text-emerald-800">
              Войти
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
