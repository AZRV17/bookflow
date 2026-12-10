import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Check, ExternalLink, Globe } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useUpdateProfileMutation } from '../api/hooks'
import { slugifyName } from '../utils/date'

export function ProfilePage() {
  const { profile, showToast } = useApp()
  const updateProfile = useUpdateProfileMutation(showToast)

  const [name, setName] = useState(profile?.name ?? '')
  const [specialization, setSpecialization] = useState(profile?.specialization ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [telegram, setTelegram] = useState(profile?.telegram ?? '')
  const [address, setAddress] = useState(profile?.address ?? '')
  const [slug, setSlug] = useState(profile?.slug ?? '')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!profile) return
    setName(profile.name)
    setSpecialization(profile.specialization)
    setBio(profile.bio)
    setPhone(profile.phone)
    setTelegram(profile.telegram)
    setAddress(profile.address)
    setSlug(profile.slug)
  }, [profile])

  if (!profile) return null

  const publicUrl = `${window.location.origin}/m/${profile.slug}`
  const displayUrl = `${window.location.host}/m/${profile.slug}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
    } catch {
      // clipboard fallback
    }
    setCopied(true)
    showToast('Ссылка на публичную страницу скопирована')
    window.setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await updateProfile.mutateAsync({
        name: name.trim() || profile.name,
        specialization: specialization.trim(),
        bio: bio.trim(),
        phone: phone.trim(),
        telegram: telegram.trim(),
        address: address.trim(),
        slug: slugifyName(slug || name),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить профиль')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Профиль мастера</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Эти данные отображаются клиентам на вашей публичной странице записи
        </p>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Globe className="h-4.5 w-4.5" />
          </span>
          <div>
            <div className="text-sm font-semibold text-zinc-900">
              Персональная ссылка для онлайн-записи
            </div>
            <div className="mt-0.5 font-mono text-xs text-emerald-800">{displayUrl}</div>
            <p className="mt-1 text-xs text-zinc-600">
              Разместите ссылку в профиле соцсетей или отправляйте клиентам — регистрация им не требуется.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-zinc-500" />
                <span>Копировать</span>
              </>
            )}
          </button>
          <Link
            to={`/m/${profile.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
          >
            <span>Открыть</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-zinc-700">
              Имя и фамилия
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div>
            <label htmlFor="prof-spec" className="block text-sm font-medium text-zinc-700">
              Специализация
            </label>
            <input
              id="prof-spec"
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-sm font-medium text-zinc-700">
            Описание
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-medium text-zinc-700">
              Телефон
            </label>
            <input
              id="prof-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div>
            <label htmlFor="prof-tg" className="block text-sm font-medium text-zinc-700">
              Telegram
            </label>
            <input
              id="prof-tg"
              type="text"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div>
            <label htmlFor="prof-slug" className="block text-sm font-medium text-zinc-700">
              Короткий адрес (slug)
            </label>
            <div className="mt-1.5 flex items-center rounded-lg border border-zinc-200 bg-zinc-50 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15">
              <span className="pl-3 text-xs text-zinc-400">/m/</span>
              <input
                id="prof-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-r-lg bg-white px-2 py-2 text-sm text-zinc-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="prof-address" className="block text-sm font-medium text-zinc-700">
            Адрес приема
          </label>
          <input
            id="prof-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-zinc-100 pt-4">
          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {updateProfile.isPending ? 'Сохранение...' : 'Сохранить профиль'}
          </button>
        </div>
      </form>
    </div>
  )
}
