"use client"

import { useEffect, useRef, useState } from 'react'

type Track = {
  id: string
  title: string
  artist: string
  cover: string
  audioSrc: string
  duration: string
}

const WHATSAPP_NUMBER = '56949728928'
const TRACK_PRICE = '$4.000 CLP'
type RepeatMode = 'off' | 'all' | 'one'

const TRACKS: Track[] = [
  {
    id: 'mamacita',
    title: 'Mamacita',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/01-mamacita.png',
    audioSrc: '/music/senpro-album/audio/01-mamacita.mp3',
    duration: '3:24',
  },
  {
    id: 'en-la-ciudad',
    title: 'En La Ciudad',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/02-en-la-ciudad.png',
    audioSrc: '/music/senpro-album/audio/02-en-la-ciudad.mp3',
    duration: '3:44',
  },
  {
    id: 'selecto',
    title: 'Selecto',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/03-selecto.png',
    audioSrc: '/music/senpro-album/audio/03-selecto.mp3',
    duration: '3:18',
  },
  {
    id: 'carpe-diem',
    title: 'Carpe Diem',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/04-carpe-diem.png',
    audioSrc: '/music/senpro-album/audio/04-carpe-diem.mp3',
    duration: '2:43',
  },
  {
    id: 'contigo-quiero-estar',
    title: 'Contigo Quiero Estar',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/05-contigo-quiero-estar.png',
    audioSrc: '/music/senpro-album/audio/05-contigo-quiero-estar.mp3',
    duration: '2:27',
  },
  {
    id: 'no-me-daba-cuenta',
    title: 'No Me Daba Cuenta',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/06-no-me-daba-cuenta.png',
    audioSrc: '/music/senpro-album/audio/06-no-me-daba-cuenta.mp3',
    duration: '2:02',
  },
  {
    id: 'duda-sistematica',
    title: 'Duda Sistemática',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/07-duda-sistematica.png',
    audioSrc: '/music/senpro-album/audio/07-duda-sistematica.mp3',
    duration: '2:52',
  },
  {
    id: 'el-tiempo-no-perdona',
    title: 'El Tiempo No Perdona',
    artist: 'SenPro',
    cover: '/music/senpro-album/covers/08-el-tiempo-no-perdona.png',
    audioSrc: '/music/senpro-album/audio/08-el-tiempo-no-perdona.mp3',
    duration: '3:09',
  },
  {
    id: 'rap-heavy',
    title: 'Rap Heavy',
    artist: 'SenPro',
    cover: '/images/portadas/3_Rap Heavy.jpg',
    audioSrc: '/music/senpro-album/audio/09-rap-heavy.mp3',
    duration: '3:19',
  },
]

const SPECTRUM_BARS = 48

export default function MusicSection() {
  const [selectedTrackId, setSelectedTrackId] = useState(TRACKS[0].id)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(parseDuration(TRACKS[0].duration))
  const [volume, setVolume] = useState(0.72)
  const [shuffleEnabled, setShuffleEnabled] = useState(false)
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off')
  const [playbackError, setPlaybackError] = useState<string | null>(null)
  const [hasLiveSpectrum, setHasLiveSpectrum] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playlistRef = useRef<HTMLDivElement | null>(null)
  const playlistDragStartRef = useRef<number | null>(null)
  const lastPlaylistWheelRef = useRef(0)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const spectrumDataRef = useRef(new Uint8Array(0))
  const pendingAutoplayRef = useRef(false)
  const playedTrackHistoryRef = useRef<number[]>([])

  const selectedTrack = TRACKS.find((track) => track.id === selectedTrackId) ?? TRACKS[0]
  const selectedIndex = TRACKS.findIndex((track) => track.id === selectedTrack.id)
  const tapeProgress = duration > 0 ? Math.min(currentTime / duration, 1) : 0

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setCurrentTime(0)
    setDuration(parseDuration(selectedTrack.duration))
    setIsPlaying(false)
    setPlaybackError(null)
  }, [selectedTrack.id])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [selectedTrack.id, volume])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let animationFrame = 0
    const draw = (timestamp: number) => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const pixelWidth = Math.round(width * pixelRatio)
      const pixelHeight = Math.round(height * pixelRatio)

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, width, height)

      const bg = context.createLinearGradient(0, 0, 0, height)
      bg.addColorStop(0, '#09110d')
      bg.addColorStop(1, '#050806')
      context.fillStyle = bg
      context.fillRect(0, 0, width, height)

      context.strokeStyle = 'rgba(251, 191, 36, 0.12)'
      context.lineWidth = 1
      for (let line = 1; line <= 4; line += 1) {
        const y = (height / 5) * line
        context.beginPath()
        context.moveTo(0, y)
        context.lineTo(width, y)
        context.stroke()
      }

      const analyser = analyserRef.current
      const spectrumData = spectrumDataRef.current
      if (analyser && spectrumData.length && isPlaying && hasLiveSpectrum) {
        analyser.getByteFrequencyData(spectrumData)
      }

      const gap = 4
      const totalGap = gap * (SPECTRUM_BARS - 1)
      const barWidth = Math.max(2, (width - totalGap) / SPECTRUM_BARS)
      const usedWidth = barWidth * SPECTRUM_BARS + totalGap
      const offsetX = (width - usedWidth) / 2

      for (let index = 0; index < SPECTRUM_BARS; index += 1) {
        let level = 0.04
        if (isPlaying && hasLiveSpectrum && spectrumData.length) {
          const lowBin = Math.floor((index / SPECTRUM_BARS) ** 1.7 * spectrumData.length)
          const highBin = Math.max(
            lowBin + 1,
            Math.floor(((index + 1) / SPECTRUM_BARS) ** 1.7 * spectrumData.length),
          )
          let sum = 0
          let count = 0
          for (let bin = lowBin; bin < Math.min(highBin, spectrumData.length); bin += 1) {
            sum += spectrumData[bin]
            count += 1
          }
          level = sum / Math.max(1, count) / 255
        } else if (isPlaying) {
          level = 0.1 + Math.abs(Math.sin(timestamp / 180 + index * 0.55)) * 0.55
        }

        const shaped = Math.pow(level, 0.85)
        const barHeight = Math.max(3, shaped * (height - 10))
        const x = offsetX + index * (barWidth + gap)
        const y = height - barHeight
        const gradient = context.createLinearGradient(0, y, 0, height)
        gradient.addColorStop(0, '#fff1b8')
        gradient.addColorStop(0.45, '#fbbf24')
        gradient.addColorStop(1, '#a85d18')
        context.fillStyle = gradient
        context.fillRect(x, y, barWidth, barHeight)

        context.fillStyle = 'rgba(255,255,255,0.12)'
        context.fillRect(x, y, barWidth, Math.min(2, barHeight))
      }

      animationFrame = window.requestAnimationFrame(draw)
    }

    animationFrame = window.requestAnimationFrame(draw)
    return () => window.cancelAnimationFrame(animationFrame)
  }, [hasLiveSpectrum, isPlaying])

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close()
      }
    }
  }, [])

  const configureSpectrum = async () => {
    const audio = audioRef.current
    if (!audio || !selectedTrack.audioSrc) return

    let canReadFrequencies = isSameOrigin(selectedTrack.audioSrc)
    if (!canReadFrequencies) {
      try {
        const response = await fetch(selectedTrack.audioSrc, { method: 'HEAD', mode: 'cors' })
        canReadFrequencies = response.ok
      } catch {
        canReadFrequencies = false
      }
    }

    if (!canReadFrequencies || !window.AudioContext) {
      setHasLiveSpectrum(false)
      return
    }

    try {
      const audioContext = audioContextRef.current ?? new window.AudioContext()
      audioContextRef.current = audioContext

      if (!sourceRef.current) {
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.8
        sourceRef.current = audioContext.createMediaElementSource(audio)
        sourceRef.current.connect(analyser)
        analyser.connect(audioContext.destination)
        analyserRef.current = analyser
        spectrumDataRef.current = new Uint8Array(analyser.frequencyBinCount)
      }

      await audioContext.resume()
      setHasLiveSpectrum(true)
    } catch {
      setHasLiveSpectrum(false)
    }
  }

  const playAudio = async () => {
    const audio = audioRef.current
    if (!audio || !selectedTrack.audioSrc) return
    setPlaybackError(null)
    await configureSpectrum()
    try {
      await audio.play()
    } catch {
      setPlaybackError('No se pudo reproducir el audio. Revisa el enlace e inténtalo nuevamente.')
    }
  }

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio || !selectedTrack.audioSrc) return

    if (!audio.paused) {
      audio.pause()
      return
    }
    await playAudio()
  }

  const stopPlayback = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setCurrentTime(0)
  }

  const selectTrack = (index: number, opts?: { autoplay?: boolean; fromHistory?: boolean }) => {
    const nextIndex = (index + TRACKS.length) % TRACKS.length
    if (TRACKS[nextIndex].id === selectedTrack.id && !opts?.autoplay) return

    if (TRACKS[nextIndex].id !== selectedTrack.id && !opts?.fromHistory) {
      playedTrackHistoryRef.current.push(selectedIndex)
    }
    pendingAutoplayRef.current = Boolean(opts?.autoplay)
    audioRef.current?.pause()
    sourceRef.current?.disconnect()
    sourceRef.current = null
    analyserRef.current = null
    spectrumDataRef.current = new Uint8Array(0)
    setHasLiveSpectrum(false)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setPlaybackError(null)
    setSelectedTrackId(TRACKS[nextIndex].id)
  }

  const handleNextTrack = () => {
    const nextIndex = shuffleEnabled
      ? (selectedIndex + 1 + Math.floor(Math.random() * (TRACKS.length - 1))) % TRACKS.length
      : (selectedIndex + 1) % TRACKS.length
    selectTrack(nextIndex, { autoplay: true })
  }

  const handlePreviousTrack = () => {
    const previousIndex =
      playedTrackHistoryRef.current.pop() ?? (selectedIndex - 1 + TRACKS.length) % TRACKS.length
    selectTrack(previousIndex, { autoplay: true, fromHistory: true })
  }

  const movePlaylistSelection = (direction: -1 | 1) => {
    const nextIndex = (selectedIndex + direction + TRACKS.length) % TRACKS.length
    selectTrack(nextIndex, { autoplay: true })
  }

  useEffect(() => {
    const playlist = playlistRef.current
    if (!playlist) return

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 15) return
      event.preventDefault()
      const now = Date.now()
      if (now - lastPlaylistWheelRef.current < 180) return
      lastPlaylistWheelRef.current = now
      movePlaylistSelection(event.deltaY > 0 ? 1 : -1)
    }

    playlist.addEventListener('wheel', handleWheel, { passive: false })
    return () => playlist.removeEventListener('wheel', handleWheel)
  }, [selectedIndex])

  const handleTrackEnded = () => {
    if (repeatMode === 'one') {
      const audio = audioRef.current
      if (audio) {
        audio.currentTime = 0
        void playAudio()
      }
      return
    }

    if (shuffleEnabled) {
      handleNextTrack()
      return
    }

    if (selectedIndex === TRACKS.length - 1 && repeatMode === 'off') {
      setIsPlaying(false)
      return
    }

    selectTrack((selectedIndex + 1) % TRACKS.length, { autoplay: true })
  }

  const handleLoadedMetadata = (event: React.SyntheticEvent<HTMLAudioElement>) => {
    const audio = event.currentTarget
    if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    if (pendingAutoplayRef.current) {
      pendingAutoplayRef.current = false
      void playAudio()
    }
  }

  const buyUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola, ¿cómo estás? Quiero comprar la copia digital original de "${selectedTrack.title}" por ${TRACK_PRICE}. Es para uso personal y no comercial.`,
  )}`

  return (
    <section id="music" className="scroll-mt-16 py-[84px] md:py-32">
      <div className="container">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm uppercase tracking-[0.3em] text-amber-400">SEN PRO · Reproductor musical</p>
            <h2 className="text-3xl font-bold sm:text-4xl">Música</h2>
            <p className="mt-3 max-w-2xl text-zinc-400">
              Reproduce la selección, sigue la señal y deja que el álbum fluya.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-zinc-300">
            <span className={`h-2 w-2 rounded-full ${isPlaying ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]' : 'bg-zinc-500'}`} />
            {isPlaying ? 'Reproduciendo ahora' : 'Listo para sonar'}
          </div>
        </div>

        <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(120%_120%_at_0%_0%,rgba(251,191,36,0.08),transparent_45%),linear-gradient(180deg,#18181b_0%,#0f1012_100%)] shadow-[0_30px_90px_rgba(0,0,0,0.55)]">
          <div className="grid min-w-0 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
            <div className="order-last p-5 sm:p-6 lg:order-first lg:p-7">
              <div className="rounded-2xl border border-amber-200/10 bg-black/40 p-4 backdrop-blur-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-200/80">Espectro de audio</p>
                    <p className="mt-1 text-xs text-zinc-500">{hasLiveSpectrum ? 'Señal en vivo' : 'Visualización adaptativa'}</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                    {isPlaying ? 'En vivo' : 'Listo'}
                  </span>
                </div>
                <div className="w-full">
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={isPlaying ? 'Espectro de audio en reproducción' : 'Espectro de audio en reposo'}
                    className="block h-24 w-full rounded-xl sm:h-[112px]"
                  />
                </div>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2 md:items-center lg:grid-cols-[390px_minmax(0,1fr)]">
                <div className="relative mx-auto min-w-0 w-full max-w-[390px] md:mx-0">
                  <div className="absolute -inset-3 rounded-[1.75rem] bg-amber-400/5 blur-2xl" />
                  <div className="relative rounded-2xl border border-black/60 bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-950 p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),0_12px_30px_rgba(0,0,0,0.4)]">
                    <div className="absolute inset-1 rounded-[1rem] border border-white/10" />
                    <div className="relative overflow-hidden rounded-xl border border-black/40 bg-gradient-to-br from-[#d6d2c4] via-[#a9a89f] to-[#777a75] p-3 text-zinc-900 shadow-inner">
                      {[0, 1, 2, 3].map((screw) => (
                        <span
                          key={screw}
                          className={`absolute h-1.5 w-1.5 rounded-full border border-zinc-700/70 bg-zinc-400 shadow-inner ${
                            screw < 2 ? 'top-2' : 'bottom-2'
                          } ${screw % 2 === 0 ? 'left-2' : 'right-2'}`}
                        />
                      ))}
                      <div className="flex items-center gap-3 px-1">
                        <img
                          src={encodeURI(selectedTrack.cover)}
                          alt={`Carátula de ${selectedTrack.title}`}
                          className="h-20 w-20 shrink-0 rounded-md border border-black/30 object-cover shadow-md"
                        />
                        <div className="flex h-20 min-w-0 flex-1 flex-col justify-center overflow-hidden">
                          <p className="text-[8px] font-bold uppercase leading-3 tracking-[0.25em] text-zinc-600">Side A · SenPro</p>
                          <h3 className="mt-1 line-clamp-2 text-base font-bold leading-4">{selectedTrack.title}</h3>
                          <p className="mt-1 truncate text-xs leading-4 text-zinc-700">{selectedTrack.artist}</p>
                        </div>
                      </div>

                      <div className="cassette-window relative mt-3 flex h-[72px] items-center justify-between overflow-hidden rounded-md border-[3px] border-zinc-500/80 bg-gradient-to-b from-[#101311] via-[#050706] to-[#191c19] px-[12%] shadow-[inset_0_4px_12px_rgba(0,0,0,0.95),0_1px_1px_rgba(255,255,255,0.35)]">
                        <svg className={`tape-ribbon absolute inset-0 z-0 h-full w-full ${isPlaying ? 'tape-traveling' : ''}`} viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
                          <path d="M 16 4 C 28 44, 37 44, 50 24 C 63 4, 72 4, 84 44" />
                        </svg>
                        {[0, 1].map((reel) => (
                          <div
                            key={reel}
                            className={`reel relative z-10 h-10 w-10 shrink-0 rounded-full border-[4px] border-zinc-500 bg-[conic-gradient(#40423e_0deg,#777a70_45deg,#343632_90deg,#85877d_135deg,#3b3d39_180deg,#777a70_225deg,#343632_270deg,#85877d_315deg,#40423e_360deg)] shadow-[0_0_0_2px_rgba(0,0,0,0.75)] ${
                              isPlaying ? (reel === 0 ? 'reel-spinning' : 'reel-spinning-reverse') : ''
                            }`}
                          >
                            <span
                              className="tape-coil"
                              style={{ transform: `scale(${reel === 0 ? 1 - tapeProgress * 0.42 : 0.58 + tapeProgress * 0.42})` }}
                            />
                            <span className="absolute inset-[30%] rounded-full border border-zinc-400/80 bg-[conic-gradient(#b8b8ae_0deg,#555750_45deg,#d0d0c4_90deg,#4c4e47_135deg,#b8b8ae_180deg,#555750_225deg,#d0d0c4_270deg,#4c4e47_315deg,#b8b8ae_360deg)] shadow-inner" />
                            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-900" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between text-[11px] tabular-nums text-zinc-400">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={duration || 0}
                      step={0.1}
                      value={currentTime}
                      disabled={!selectedTrack.audioSrc || !duration}
                      aria-label={`Posición de ${selectedTrack.title}`}
                      onChange={(event) => {
                        const time = Number(event.target.value)
                        if (audioRef.current) audioRef.current.currentTime = time
                        setCurrentTime(time)
                      }}
                      className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                    />

                    <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShuffleEnabled((enabled) => !enabled)}
                          aria-label={shuffleEnabled ? 'Desactivar reproducción aleatoria' : 'Activar reproducción aleatoria'}
                          aria-pressed={shuffleEnabled}
                          className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                            shuffleEnabled
                              ? 'border-amber-300/60 bg-amber-300/10 text-amber-200'
                              : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-amber-300/40 hover:text-amber-200'
                          }`}
                        >
                          <ShuffleIcon />
                        </button>
                        <button
                          type="button"
                          onClick={handlePreviousTrack}
                          aria-label="Canción anterior"
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-200 transition hover:border-amber-300/40 hover:text-amber-200"
                        >
                          <PrevIcon />
                        </button>
                        <button
                          type="button"
                          onClick={togglePlayback}
                          disabled={!selectedTrack.audioSrc}
                          className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-400 text-black shadow-[0_10px_30px_rgba(251,191,36,0.35)] transition hover:scale-[1.03] hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 disabled:shadow-none"
                          aria-label={`${isPlaying ? 'Pausar' : 'Reproducir'} ${selectedTrack.title}`}
                        >
                          {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>
                        <button
                          type="button"
                          onClick={handleNextTrack}
                          aria-label="Canción siguiente"
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-200 transition hover:border-amber-300/40 hover:text-amber-200"
                        >
                          <NextIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRepeatMode((mode) => (mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off'))
                          }
                          aria-label={
                            repeatMode === 'off'
                              ? 'Activar repetir playlist'
                              : repeatMode === 'all'
                                ? 'Repetir una canción'
                                : 'Desactivar repetición'
                          }
                          aria-pressed={repeatMode !== 'off'}
                          title={`Repetición: ${repeatMode === 'off' ? 'desactivada' : repeatMode === 'all' ? 'playlist' : 'tema'}`}
                          className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition ${
                            repeatMode !== 'off'
                              ? 'border-amber-300/60 bg-amber-300/10 text-amber-200'
                              : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-amber-300/40 hover:text-amber-200'
                          }`}
                        >
                          <RepeatIcon />
                          {repeatMode === 'one' && (
                            <span className="absolute -right-0.5 -top-0.5 rounded-full bg-amber-300 px-1 text-[8px] font-bold text-black">1</span>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex min-w-0 items-center gap-3">
                      <VolumeIcon />
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={volume}
                        aria-label="Volumen"
                        onChange={(event) => setVolume(Number(event.target.value))}
                        style={{
                          background: `linear-gradient(to right, #fbbf24 ${volume * 100}%, rgba(255,255,255,0.12) ${volume * 100}%)`,
                        }}
                        className="h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-full accent-amber-400"
                      />
                      <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-zinc-500">
                        {Math.round(volume * 100)}%
                      </span>
                    </div>
                  </div>

                  {playbackError && <p role="alert" className="mt-3 text-sm text-red-400">{playbackError}</p>}
                </div>
              </div>

              <audio
                key={selectedTrack.id}
                ref={audioRef}
                src={selectedTrack.audioSrc}
                preload="metadata"
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onLoadedMetadata={handleLoadedMetadata}
                onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={handleTrackEnded}
              />

              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold uppercase text-amber-200">{TRACK_PRICE} · copia digital original</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Copia digital original para uso personal y no comercial.
                  </p>
                </div>
                <a
                  href={buyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-fit items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-2 text-xs font-bold text-black shadow-[0_0_16px_rgba(251,191,36,0.16)] transition hover:shadow-[0_0_24px_rgba(251,191,36,0.3)] sm:self-center"
                >
                  <WhatsAppIcon />
                  Comprar por WhatsApp
                </a>
              </div>
            </div>

            <aside className="order-first min-w-0 border-b border-white/10 bg-black/20 p-4 sm:p-5 lg:order-last lg:flex lg:flex-col lg:border-b-0 lg:border-l lg:border-t-0 lg:p-6">
              <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-amber-300/70">Playlist</p>
                  <h3 className="mt-1 text-xl font-bold">Selección musical</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{TRACKS.length} temas</span>
                  <button
                    type="button"
                    aria-label="Tema anterior"
                    onClick={() => movePlaylistSelection(-1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-amber-300/40 hover:text-amber-200"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m7 14 5-5 5 5" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label="Tema siguiente"
                    onClick={() => movePlaylistSelection(1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-amber-300/40 hover:text-amber-200"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m7 10 5 5 5-5" />
                    </svg>
                  </button>
                </div>
              </div>

              <div
                ref={playlistRef}
                role="group"
                aria-label="Rueda de temas. Usa la rueda, arrastra o selecciona una carátula."
                tabIndex={0}
                onPointerDown={(event) => {
                  if (event.pointerType === 'mouse' && event.button !== 0) return
                  playlistDragStartRef.current = event.clientY
                }}
                onPointerUp={(event) => {
                  const startY = playlistDragStartRef.current
                  playlistDragStartRef.current = null
                  if (startY === null || Math.abs(startY - event.clientY) < 32) return
                  movePlaylistSelection(startY > event.clientY ? 1 : -1)
                }}
                onPointerCancel={() => {
                  playlistDragStartRef.current = null
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                    event.preventDefault()
                    movePlaylistSelection(1)
                    playlistRef.current?.focus()
                  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                    event.preventDefault()
                    movePlaylistSelection(-1)
                    playlistRef.current?.focus()
                  } else if (event.key === 'Home') {
                    event.preventDefault()
                    selectTrack(0, { autoplay: true })
                    playlistRef.current?.focus()
                  } else if (event.key === 'End') {
                    event.preventDefault()
                    selectTrack(TRACKS.length - 1, { autoplay: true })
                    playlistRef.current?.focus()
                  }
                }}
                className="playlist-wheel relative h-[300px] min-w-0 touch-none select-none overflow-hidden rounded-2xl border border-white/5 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.08),transparent_72%)] [perspective:900px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:h-[340px] lg:h-auto lg:min-h-[320px] lg:flex-1"
              >
                <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[68px] w-full max-w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-amber-300/20 bg-amber-300/[0.03]" />
                <div className="absolute inset-0 [transform-style:preserve-3d]">
                  {TRACKS.map((track, index) => {
                    const isSelected = track.id === selectedTrack.id
                    const midpoint = Math.floor(TRACKS.length / 2)
                    const offset =
                      ((index - selectedIndex + TRACKS.length + midpoint) % TRACKS.length) - midpoint
                    const distance = Math.abs(offset)
                    const isVisible = distance <= 2
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            void togglePlayback()
                          } else {
                            selectTrack(index, { autoplay: true })
                          }
                        }}
                        tabIndex={isVisible ? 0 : -1}
                        aria-hidden={!isVisible}
                        aria-current={isSelected ? 'true' : undefined}
                        style={{
                          transform: `translate(-50%, -50%) rotateX(${offset * 28}deg) translateZ(var(--wheel-radius))`,
                          opacity: isVisible ? 1 - distance * 0.19 : 0,
                          zIndex: TRACKS.length - distance,
                          backfaceVisibility: 'hidden',
                          pointerEvents: isVisible ? 'auto' : 'none',
                        }}
                        className={`group absolute left-1/2 top-1/2 flex h-[68px] w-full max-w-[270px] items-center gap-3 rounded-xl border p-2 text-left transition-all duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                          isSelected
                            ? 'border-amber-300/60 bg-amber-300/[0.08] shadow-[0_0_18px_rgba(251,191,36,0.08),inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'border-white/10 bg-zinc-900/90 hover:border-amber-300/30 hover:bg-zinc-800'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={encodeURI(track.cover)}
                            alt=""
                            className="h-12 w-12 rounded-lg object-cover"
                            loading="lazy"
                          />
                          <span className={`absolute inset-0 flex items-center justify-center rounded-xl bg-black/35 text-white transition ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            {isSelected && isPlaying ? <PauseIcon small /> : <PlayIcon small />}
                          </span>
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-sm font-semibold ${isSelected ? 'text-amber-100' : 'text-zinc-100'}`}>
                            {track.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-zinc-500">{track.artist}</span>
                        </span>
                        <span className={`shrink-0 text-[11px] tabular-nums ${isSelected ? 'text-amber-200' : 'text-zinc-500'}`}>
                          {track.duration}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-[#101114] to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-[#101114] to-transparent" />
              </div>
            </aside>
          </div>
        </div>
      </div>

      <style jsx>{`
        .playlist-wheel {
          --wheel-radius: clamp(100px, 16vh, 132px);
        }

        @media (min-width: 1024px) {
          .playlist-wheel {
            --wheel-radius: clamp(105px, 18vh, 145px);
          }
        }

        .reel-spinning {
          animation: reel-spin 6s linear infinite;
        }

        .reel-spinning-reverse {
          animation: reel-spin 4.5s linear infinite reverse;
        }

        .tape-coil {
          position: absolute;
          inset: 4px;
          border: 3px solid #c4a260;
          border-radius: 50%;
          background: radial-gradient(circle, #171714 0 46%, #d1b36e 49% 58%, #51452d 62% 66%, transparent 70%);
          box-shadow: 0 0 3px rgba(0, 0, 0, 0.9), inset 0 0 2px #e1cc91;
        }

        .tape-ribbon path {
          fill: none;
          stroke: #c4a260;
          stroke-width: 1.3;
          stroke-dasharray: 3 1.5;
          filter: drop-shadow(0 0 2px rgba(232, 199, 123, 0.75));
        }

        .tape-traveling path {
          animation: tape-travel 0.45s linear infinite;
        }

        @keyframes tape-travel {
          to {
            stroke-dashoffset: -9;
          }
        }

        @keyframes reel-spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </section>
  )
}

function PlayIcon({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 22
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l10-6.5L8 5.5z" />
    </svg>
  )
}

function PauseIcon({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 22
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  )
}

function PrevIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 6h2v12H7zM19 6l-8.5 6L19 18z" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15 6h2v12h-2zM5 18l8.5-6L5 6z" />
    </svg>
  )
}

function ShuffleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 14 4 4-4 4M18 2l4 4-4 4" />
      <path d="M2 18h2.5a6 6 0 0 0 4.2-1.7L17 8M2 6h2.5a6 6 0 0 1 4.2 1.7l1.2 1.2M14 14l2.8 2.3A6 6 0 0 0 21 18h1M14 10l2.8-2.3A6 6 0 0 1 21 6h1" />
    </svg>
  )
}

function RepeatIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.2 11.6a8.2 8.2 0 0 1-12.1 7.2L3 20l1.2-4.9a8.2 8.2 0 1 1 16-3.5Z" />
      <path d="M8.2 7.7c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4-.1.6.4.7 1.1 1.5 1.9 1.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .8-.4 1.5-1 1.8-.5.3-1.2.4-2.1.1-1-.3-2.1-.9-3.3-2.1-1-.9-1.7-2.1-1.9-3.1-.2-.9 0-1.6.4-2.1Z" />
    </svg>
  )
}

function VolumeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 text-zinc-400" aria-hidden="true">
      <path d="M11 5 6.5 9H3v6h3.5L11 19z" />
      <path d="M15.5 8.5a4 4 0 0 1 0 7" />
    </svg>
  )
}

function isSameOrigin(source: string) {
  try {
    return new URL(source, window.location.href).origin === window.location.origin
  } catch {
    return false
  }
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}

function parseDuration(duration: string) {
  const [minutes, seconds] = duration.split(':').map(Number)
  return minutes * 60 + seconds
}
