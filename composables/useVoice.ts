// 🎤 สมองหู — แปลงเสียงเป็นข้อความด้วย Web Speech API (ฟรี ไม่ต้องต่อ service)
// รองรับ Chrome/Android (vivo Y20) · ถ้าไม่รองรับ → ผู้ใช้พิมพ์แทนได้

export function useVoice() {
  const listening = useState<boolean>('voice-listening', () => false)
  const interim = useState<string>('voice-interim', () => '')
  const supported = useState<boolean>('voice-supported', () => false)
  const error = useState<string>('voice-error', () => '')

  let recognition: any = null

  if (import.meta.client) {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    supported.value = Boolean(SR)
  }

  function stop() {
    try {
      recognition?.stop()
    } catch {
      /* ignore */
    }
    listening.value = false
  }

  /** เริ่มฟัง แล้วเรียก onResult เมื่อได้ประโยค */
  function listen(onResult: (text: string) => void, opts: { lang?: string } = {}) {
    if (!import.meta.client) return false
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      error.value = 'เบราว์เซอร์นี้ไม่รองรับการพูด — พิมพ์แทนได้เลยครับ'
      return false
    }

    error.value = ''
    interim.value = ''
    recognition = new SR()
    recognition.lang = opts.lang ?? 'th-TH'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      listening.value = true
    }

    recognition.onresult = (event: any) => {
      let final = ''
      let temp = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i]
        if (res.isFinal) final += res[0].transcript
        else temp += res[0].transcript
      }
      interim.value = temp
      if (final) {
        listening.value = false
        interim.value = ''
        onResult(final.trim())
      }
    }

    recognition.onerror = (e: any) => {
      listening.value = false
      interim.value = ''
      const code = e?.error ?? ''
      error.value =
        code === 'not-allowed'
          ? 'ยังไม่ได้อนุญาตไมโครโฟน — แตะไอคอน 🔒 แล้วเปิดสิทธิ์ "ไมโครโฟน"'
          : code === 'no-speech'
            ? 'ไม่ได้ยินเสียงครับ ลองพูดอีกครั้ง'
            : code === 'network'
              ? 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ (การฟังเสียงต้องใช้ออนไลน์)'
              : 'ฟังไม่ชัด — ลองพูดใหม่หรือพิมพ์แทน'
    }

    recognition.onend = () => {
      listening.value = false
    }

    try {
      recognition.start()
      return true
    } catch {
      error.value = 'เปิดไมโครโฟนไม่ได้ — ลองใหม่อีกครั้ง'
      return false
    }
  }

  return { listening, interim, supported, error, listen, stop }
}
