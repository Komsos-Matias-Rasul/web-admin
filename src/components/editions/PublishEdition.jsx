'use client'

import { useEffect, useState } from "react"
import { ModalComponent } from "../ModalComponent"
import { FaCheck } from "react-icons/fa"
import { toast } from "sonner"

const CONFIRM_KEYWORD = "AKTIFKAN"

const publishEdition = async (editionId) => {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/core/editions/${editionId}/publish`, {
    method: "PUT",
  })
  if (!res.ok) {
    const jsonData = await res.json().catch(() => null)
    const reason = jsonData?.data?.error ?? res.statusText
    const traceId = jsonData?._id ? ` (${jsonData._id})` : ""
    throw new Error(`${res.status} ${reason}${traceId}`)
  }
}

export const PublishEdition = ({ editionId, editionTitle, activeEditionTitle, onSuccess }) => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isAgreed, setIsAgreed] = useState(false)
  const [confirmText, setConfirmText] = useState("")

  const isConfirmValid =
    isAgreed && confirmText.trim().toUpperCase() === CONFIRM_KEYWORD

  const resetState = () => {
    setIsAgreed(false)
    setConfirmText("")
  }

  const handleOpen = () => {
    resetState()
    setIsModalOpen(true)
  }

  const handleCancel = () => {
    if (isLoading) return
    setIsModalOpen(false)
    resetState()
  }

  useEffect(() => {
    if (!isModalOpen) return
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !isLoading) {
        setIsModalOpen(false)
        resetState()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isModalOpen, isLoading])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!isConfirmValid || isLoading) return

    setIsLoading(true)
    try {
      await publishEdition(editionId)
      toast.success("Edisi berhasil diterbitkan dan diaktifkan")
      setIsModalOpen(false)
      resetState()
      onSuccess?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="bg-emerald-500 text-white hover:bg-emerald-400 active:bg-emerald-600 p-2 rounded-lg transition-colors cursor-pointer"
        aria-label="publish"
        title="Publikasi & Aktifkan Edisi"
        onClick={handleOpen}
      >
        <FaCheck size={15} />
      </button>
      <ModalComponent isOpen={isModalOpen} onBackdropClick={handleCancel}>
        <form
          onSubmit={onSubmit}
          className="w-[30rem] max-w-[90vw] text-left p-2"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`publish-edition-title-${editionId}`}
        >
          <p
            id={`publish-edition-title-${editionId}`}
            className="text-dark-primary text-lg font-bold"
          >
            Konfirmasi Publikasi &amp; Aktivasi Edisi
          </p>

          <div className="mt-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-3 text-sm leading-relaxed">
            <p className="font-semibold mb-1">Perhatian sebelum melanjutkan:</p>
            <ul className="list-disc pl-5 flex flex-col gap-1">
              <li>
                Edisi{" "}
                <span className="font-bold">
                  &ldquo;{editionTitle || "ini"}&rdquo;
                </span>{" "}
                akan langsung <b>tayang ke publik</b> dan menjadi edisi{" "}
                <b>ACTIVE</b> utama di website Zaitun
                {activeEditionTitle ? (
                  <>
                    {" "}
                    (menggantikan edisi aktif saat ini:{" "}
                    <span className="font-semibold">
                      &ldquo;{activeEditionTitle}&rdquo;
                    </span>
                    )
                  </>
                ) : null}
                .
              </li>
              <li>
                Tindakan ini <b>tidak dapat dibatalkan</b>. Jika Anda hanya
                ingin menulis atau mengedit artikel, klik <b>Batalkan</b> lalu
                gunakan tombol ikon buku biru.
              </li>
            </ul>
          </div>

          <label className="mt-4 flex items-start gap-2.5 text-sm text-dark-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAgreed}
              onChange={(e) => setIsAgreed(e.target.checked)}
              disabled={isLoading}
              className="mt-1 h-4 w-4 accent-blue-primary cursor-pointer"
            />
            <span>
              Saya sudah memastikan sampul serta artikel pada edisi ini siap
              dipublikasikan dan dijadikan edisi <b>ACTIVE</b>.
            </span>
          </label>

          <div className="mt-4 flex flex-col gap-1.5">
            <label
              htmlFor={`confirm-publish-input-${editionId}`}
              className="text-sm text-dark-primary/80 font-semibold"
            >
              Ketik kata <span className="text-rose-600 font-bold">{CONFIRM_KEYWORD}</span> untuk
              melanjutkan: <span className="text-rose-500">*</span>
            </label>
            <input
              id={`confirm-publish-input-${editionId}`}
              type="text"
              placeholder={CONFIRM_KEYWORD}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
              className="bg-neutral-200 rounded-lg px-4 py-2 text-sm text-dark-primary focus:outline-none focus:ring-2 focus:ring-blue-primary disabled:opacity-50"
            />
          </div>

          <div className="flex w-full justify-end gap-2 mt-5">
            <button
              className="text-dark-primary/75 font-bold hover:bg-neutral-200 active:bg-neutral-300 px-4 py-2 rounded-lg transition-colors cursor-pointer min-w-28 disabled:text-dark-primary/30 disabled:bg-transparent disabled:cursor-not-allowed"
              type="button"
              onClick={handleCancel}
              disabled={isLoading}
            >
              Batalkan
            </button>
            <button
              className="text-white font-bold bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 px-4 py-2 rounded-lg transition-colors cursor-pointer min-w-36 disabled:bg-emerald-600/30 disabled:cursor-not-allowed"
              type="submit"
              disabled={!isConfirmValid || isLoading}
            >
              {isLoading ? (
                <div className="flex justify-center items-center w-full">
                  <span className="loader"></span>
                </div>
              ) : (
                "Publikasi & Aktifkan"
              )}
            </button>
          </div>
        </form>
      </ModalComponent>
    </>
  )
}
