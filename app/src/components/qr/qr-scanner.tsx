'use client'

/**
 * src/components/qr/qr-scanner.tsx — quét mã QR bằng camera điện thoại.
 *
 * Dùng `@zxing/browser`, thư viện đọc mã vạch chạy hoàn toàn trong trình duyệt.
 * Không có ảnh nào rời khỏi máy người dùng: khung hình được giải mã ngay tại
 * chỗ, và chỉ chuỗi kết quả mới đi tiếp.
 *
 * Ba thứ bắt buộc phải xử lý, và mỗi thứ đều đã làm hỏng một bản nháp:
 *
 *   1. **Quyền camera.** Người dùng có thể từ chối. Khi đó phải hiện đường
 *      thoát khác (nhập mã bằng tay), không để họ mắc kẹt.
 *   2. **HTTPS.** Trình duyệt chỉ cho truy cập camera trên trang HTTPS hoặc
 *      localhost. Chạy thử qua địa chỉ IP trong mạng LAN sẽ bị chặn.
 *   3. **Dọn dẹp.** Không tắt stream khi rời trang thì đèn camera vẫn sáng và
 *      pin vẫn tụt. Đây là lỗi người dùng nhìn thấy được ngay.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { AlertTriangle, Camera, CameraOff, Keyboard, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/field'

type Status = 'idle' | 'starting' | 'scanning' | 'denied' | 'unsupported' | 'error'

export function QrScanner() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [manual, setManual] = useState('')

  const handleCode = useCallback(
    (text: string) => {
      // Mã có thể là URL đầy đủ ("https://…/q/K7M2P9QW") hoặc chỉ phần mã.
      const match = /\/q\/([0-9A-Z]{6,12})/i.exec(text) ?? /^([0-9A-Z]{6,12})$/i.exec(text.trim())
      if (!match) {
        setMessage('Mã này không phải mã của LostLink School.')
        return
      }
      controlsRef.current?.stop()
      router.push(`/q/${match[1]!.toUpperCase()}`)
    },
    [router],
  )

  const start = useCallback(async () => {
    setStatus('starting')
    setMessage('')

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      setMessage(
        'Trình duyệt này không cho phép dùng camera. Trên máy tính, hãy nhập mã bằng tay ở ô bên dưới.',
      )
      return
    }

    try {
      // Nạp thư viện ngay lúc cần chứ không lúc tải trang: nó nặng khoảng
      // vài trăm kilobyte và phần lớn người vào trang sẽ không quét.
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      const reader = new BrowserQRCodeReader()

      const controls = await reader.decodeFromVideoDevice(
        undefined, // undefined = để trình duyệt tự chọn, thường là camera sau
        videoRef.current!,
        (result, error) => {
          if (result) handleCode(result.getText())
          // `error` bắn liên tục ở mỗi khung hình không có mã — bỏ qua là đúng.
          void error
        },
      )

      controlsRef.current = controls
      setStatus('scanning')
    } catch (error) {
      const name = (error as { name?: string })?.name
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatus('denied')
        setMessage(
          'Bạn đã từ chối quyền camera. Mở phần cài đặt quyền của trình duyệt để bật lại, hoặc nhập mã bằng tay.',
        )
      } else if (name === 'NotFoundError') {
        setStatus('error')
        setMessage('Không tìm thấy camera nào trên thiết bị này.')
      } else {
        setStatus('error')
        setMessage('Không mở được camera. Thử tải lại trang, hoặc nhập mã bằng tay.')
      }
    }
  }, [handleCode])

  useEffect(() => {
    return () => controlsRef.current?.stop()
  }, [])

  return (
    <div className="space-y-6">
      <div className="glass relative aspect-square w-full max-w-md overflow-hidden rounded-3xl sm:aspect-[4/3]">
        <video
          ref={videoRef}
          className="size-full object-cover"
          playsInline
          muted
          aria-label="Khung hình camera"
        />

        {status === 'scanning' && <ScanOverlay />}

        {status !== 'scanning' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[var(--bg-sunken)]/80 p-6 text-center">
            {status === 'starting' ? (
              <>
                <Loader2 className="text-brand-400 size-9 animate-spin" />
                <p className="text-sm text-[var(--fg-muted)]">Đang mở camera…</p>
              </>
            ) : status === 'idle' ? (
              <>
                <Camera className="text-brand-400 size-10" />
                <div>
                  <p className="font-semibold">Quét mã QR dán trên tường</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                    Hướng camera vào tờ giấy có mã QR ở phòng học hoặc khu vực bạn đang đứng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={start}
                  className="from-brand-600 to-aqua-500 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r px-6 text-sm font-semibold text-white"
                >
                  <Camera className="size-4.5" />
                  Bật camera
                </button>
              </>
            ) : (
              <>
                <CameraOff className="size-10 text-amber-400" />
                <p className="max-w-sm text-sm leading-relaxed text-[var(--fg-muted)]">{message}</p>
                <button
                  type="button"
                  onClick={start}
                  className="glass rounded-xl px-5 py-2.5 text-sm font-medium"
                >
                  Thử lại
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {message && status === 'scanning' && (
        <p className="flex items-center gap-2 text-sm text-amber-300">
          <AlertTriangle className="size-4" />
          {message}
        </p>
      )}

      <div className="glass max-w-md space-y-3 rounded-2xl p-5">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Keyboard className="size-4" />
          Hoặc nhập mã dưới tờ giấy
        </p>
        <p className="text-xs leading-relaxed text-[var(--fg-subtle)]">
          Mỗi tờ giấy QR đều in kèm một mã 8 ký tự ở dưới. Gõ mã đó vào đây nếu camera không dùng
          được.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            handleCode(manual)
          }}
          className="flex gap-2"
        >
          <Input
            value={manual}
            onChange={(event) => setManual(event.target.value.toUpperCase())}
            placeholder="K7M2P9QW"
            maxLength={12}
            className="font-mono tracking-[0.18em] uppercase"
            aria-label="Mã QR"
          />
          <button
            type="submit"
            disabled={manual.length < 6}
            className="from-brand-600 to-aqua-500 h-12 shrink-0 rounded-xl bg-gradient-to-r px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Đi tới
          </button>
        </form>
      </div>
    </div>
  )
}

/** Khung ngắm và vệt quét — chỉ để trang trí, camera không cần nó để hoạt động. */
function ScanOverlay() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute inset-[18%] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
        {[
          'top-0 left-0 border-t-3 border-l-3 rounded-tl-2xl',
          'top-0 right-0 border-t-3 border-r-3 rounded-tr-2xl',
          'bottom-0 left-0 border-b-3 border-l-3 rounded-bl-2xl',
          'bottom-0 right-0 border-b-3 border-r-3 rounded-br-2xl',
        ].map((corner) => (
          <span key={corner} className={`border-aqua-400 absolute size-10 ${corner}`} />
        ))}
        <motion.div
          className="via-aqua-400 absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent to-transparent"
          animate={{ top: ['6%', '94%', '6%'] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <p className="absolute inset-x-0 bottom-5 text-center text-xs text-white/80">
        Đưa mã QR vào trong khung
      </p>
    </div>
  )
}
