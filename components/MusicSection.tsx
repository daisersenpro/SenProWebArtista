"use client"

import { useEffect, useRef, useState } from 'react'

type Track = {
  id: string
  title: string
  artist: string
  cover: string
  audioSrc?: string
}

const WHATSAPP_NUMBER = '56949728928'

const TRACKS: Track[] = [
  {
    id: 'selecto',
    title: 'Selecto',
    artist: 'SenPro',
    cover: '/images/portadas/1_Selecto.jpg',
  },
  {
    id: 'el-tiempo-no-perdona',
    title: 'El Tiempo No Perdona',
    artist: 'SenPro',
    cover: '/images/portadas/5_El tiempo no perdona.jpg',
  },
  {
    id: 'rap-heavy',
    title: 'Rap Heavy',
    artist: 'SenPro',
    cover: '/images/portadas/3_Rap Heavy.jpg',
  },
  {
    id: 'no-me-daba-cuenta',
    title: 'No Me Daba Cuenta',
    artist: 'SenPro',
    cover: '/images/portadas/2_No me daba cuenta.jpg',
  },
  {
    id: 'mamacita',
    title: 'Mamacita (ft. Kogollete)',
    artist: 'SenPro ft. Kogollete',
    cover: '/images/hero-graffiti.png',
  },
  {
    id: 'en-la-ciudad',
    title: 'En La Ciudad',
    artist: 'SenPro',
    cover: '/images/hero-graffiti.png',
  },
]

const SPECTRUM_BARS = 48

export default function MusicSection() {
  const [selectedTrackId, setSelectedTrackId] = useState(TRACKS[0].id)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.72)
  const [playbackError, setPlaybackError] = useState<string | null>(null)
  const [hasLiveSpectrum, setHasLiveSpectrum] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const spectrumDataRef = useRef(new Uint8Array(0))
  const selectedTrack = TRACKS.find((track) => track.id === selectedTrackId) ?? TRACKS[0]
  const selectedIndex = TRACKS.findIndex((track) => track.id === selectedTrack.id)
  const tapeProgress = duration > 0 ? Math.min(currentTime / duration, 1) : 0

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setCurrentTime(0)
    setDuration(0)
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
      context.fillStyle = '#07100d'
      context.fillRect(0, 0, width, height)

      context.strokeStyle = 'rgba(126, 181, 133, 0.12)'
      context.lineWidth = 1
      for (let line = 1; line <= 3; line += 1) {
        const y = (height / 4) * line
        context.beginPath()
        context.moveTo(0, y)
        context.lineTo(width, y)
        context.stroke()
      }

      const analyser = analyserRef.current
      const spectrumData = spectrumDataRef.current
      if (analyser && spectrumData && isPlaying && hasLiveSpectrum) {
        analyser.getByteFrequencyData(spectrumData)
      }

      const gap = 3
      const barWidth = (width - gap * (SPECTRUM_BARS - 1)) / SPECTRUM_BARS
      for (let index = 0; index < SPECTRUM_BARS; index += 1) {
        let level = 0.035
        if (isPlaying && hasLiveSpectrum && spectrumData) {
          const lowBin = Math.floor((index / SPECTRUM_BARS) ** 2 * spectrumData.length)
          const highBin = Math.max(
            lowBin + 1,
            Math.floor(((index + 1) / SPECTRUM_BARS) ** 2 * spectrumData.length),
          )
          let sum = 0
          for (let bin = lowBin; bin < Math.min(highBin, spectrumData.length); bin += 1) {
            sum += spectrumData[bin]
          }
          level = sum / Math.max(1, Math.min(highBin, spectrumData.length) - lowBin) / 255
        } else if (isPlaying) {
          level = 0.12 + Math.abs(Math.sin(timestamp / 190 + index * 0.62)) * 0.68
        }

        const barHeight = Math.max(3, level * (height - 8))
        const x = index * (barWidth + gap)
        const y = height - barHeight
        const gradient = context.createLinearGradient(0, y, 0, height)
        gradient.addColorStop(0, '#f4d276')
        gradient.addColorStop(0.55, '#79c88c')
        gradient.addColorStop(1, '#3c8b70')
        context.fillStyle = gradient
        context.fillRect(x, y, barWidth, barHeight)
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
        analyser.smoothingTimeConstant = 0.78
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

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio || !selectedTrack.audioSrc) return

    setPlaybackError(null)
    if (!audio.paused) {
      audio.pause()
      return
    }

    await configureSpectrum()
    try {
      await audio.play()
    } catch {
      setPlaybackError('No se pudo reproducir el audio. Revisa el enlace e inténtalo nuevamente.')
    }
  }

  const stopPlayback = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setCurrentTime(0)
  }

  const selectTrack = (index: number) => {
    const nextIndex = (index + TRACKS.length) % TRACKS.length
    if (TRACKS[nextIndex].id === selectedTrack.id) return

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

  const buyUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola, quiero comprar la canción "${selectedTrack.title}". Después de confirmar el pago, coordino contigo la entrega por WhatsApp.`,
  )}`

  return (
    <section id="music" className="py-24">
      <div className="container">
        <div className="mb-10">
          <p className="mb-2 text-sm uppercase tracking-[0.3em] text-amber-400">Frecuencia SenPro</p>
          <h2 className="text-3xl font-bold sm:text-4xl">Música</h2>
          <p className="mt-3 max-w-2xl text-zinc-400">
            Elige un tema, dale play y escucha el lado A.
          </p>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-amber-200/15 bg-[#171817] shadow-[0_30px_90px_rgba(0,0,0,0.65)] lg:grid-cols-[1.25fr_0.75fr]">
          <div className="relative p-5 sm:p-8">
            <div className="pointer-events-none absolute inset-3 rounded-[1.35rem] border border-white/[0.04]" />
            <div className="relative">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-200">SenPro</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-zinc-500">Stereo cassette system</p>
                </div>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/5 px-3 py-1 text-[10px] font-semibold tracking-widest text-emerald-200">
                  {isPlaying ? 'PLAY' : 'STANDBY'}
                </span>
              </div>

              <div className="rounded-xl border border-emerald-200/15 bg-[#050907] p-3 shadow-[inset_0_0_25px_rgba(16,185,129,0.08)]">
                <div className="mb-2 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.22em] text-emerald-200/70">
                  <span>{hasLiveSpectrum ? 'Spectrum analyzer · live' : 'Frequency analyzer'}</span>
                  <span>{isPlaying ? '● Signal' : 'No signal'}</span>
                </div>
                <canvas
                  ref={canvasRef}
                  role="img"
                  aria-label={isPlaying ? 'Espectro de audio en reproducción' : 'Espectro de audio en reposo'}
                  className="h-24 w-full sm:h-32"
                />
              </div>

              <div className="mt-5 grid grid-cols-1 items-center gap-4 md:grid-cols-[54px_minmax(0,1fr)_54px]">
                <div className="hidden items-center justify-center md:flex"><Speaker /></div>

                <div className="relative rounded-2xl border border-black/60 bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-950 p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),0_12px_30px_rgba(0,0,0,0.4)] sm:p-3">
                  <div className="absolute inset-1 rounded-[0.9rem] border border-white/10" />
                  <div className="relative overflow-hidden rounded-xl border border-black/40 bg-gradient-to-br from-[#d6d2c4] via-[#a9a89f] to-[#777a75] p-2.5 text-zinc-900 shadow-inner sm:p-3">
                    {[0, 1, 2, 3].map((screw) => (
                      <span
                        key={screw}
                        className={`absolute h-1.5 w-1.5 rounded-full border border-zinc-700/70 bg-zinc-400 shadow-inner ${
                          screw < 2 ? 'top-1.5' : 'bottom-1.5'
                        } ${screw % 2 === 0 ? 'left-1.5' : 'right-1.5'}`}
                      />
                    ))}
                    <div className="flex items-center gap-3 px-1">
                      <img
                        src={encodeURI(selectedTrack.cover)}
                        alt={`Carátula de ${selectedTrack.title}`}
                        className="h-20 w-20 shrink-0 rounded-sm border border-black/30 object-cover shadow-md sm:h-24 sm:w-24"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-zinc-600">Side A · SenPro</p>
                        <h3 className="mt-1 line-clamp-2 text-base font-bold sm:text-lg">{selectedTrack.title}</h3>
                        <p className="mt-1 truncate text-sm text-zinc-700">{selectedTrack.artist}</p>
                      </div>
                    </div>

                    <div className="cassette-window relative mt-3 flex h-[82px] items-center justify-between overflow-hidden rounded-md border-[3px] border-zinc-500/80 bg-gradient-to-b from-[#101311] via-[#050706] to-[#191c19] px-[12%] shadow-[inset_0_4px_12px_rgba(0,0,0,0.95),0_1px_1px_rgba(255,255,255,0.35)]">
                      <svg className={`tape-ribbon absolute inset-0 z-0 h-full w-full ${isPlaying ? 'tape-traveling' : ''}`} viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M 16 4 C 28 44, 37 44, 50 24 C 63 4, 72 4, 84 44" />
                      </svg>
                      {[0, 1].map((reel) => (
                        <div
                          key={reel}
                          className={`reel relative z-10 h-12 w-12 shrink-0 rounded-full border-[4px] border-zinc-500 bg-[conic-gradient(#40423e_0deg,#777a70_45deg,#343632_90deg,#85877d_135deg,#3b3d39_180deg,#777a70_225deg,#343632_270deg,#85877d_315deg,#40423e_360deg)] shadow-[0_0_0_2px_rgba(0,0,0,0.75)] ${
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

                    <div className="mt-2 flex items-center justify-between px-1">
                      <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-zinc-600">Dolby · High bias</span>
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-1 rounded-full bg-zinc-600" />
                        <span className="h-1 w-1 rounded-full bg-zinc-600" />
                        <span className="h-1 w-1 rounded-full bg-zinc-600" />
                      </span>
                      <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-zinc-600">90 min</span>
                    </div>
                  </div>
                  <div className="hidden items-center justify-center md:flex"><Speaker /></div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-3">
                <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Volume</span>
                <button
                  type="button"
                  aria-label="Bajar volumen"
                  onClick={() => setVolume((value) => Math.max(0, Math.round((value - 0.1) * 10) / 10))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-600 bg-zinc-800 text-sm text-zinc-300 transition hover:border-amber-300 hover:text-amber-200"
                >
                  −
                </button>
                <div
                  className="radio-knob relative h-10 w-10 rounded-full border border-zinc-500 bg-[conic-gradient(from_30deg,#555_0deg,#aaa_55deg,#333_120deg,#888_185deg,#252525_250deg,#777_310deg,#555_360deg)] p-1 shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                  style={{ transform: `rotate(${-135 + volume * 270}deg)` }}
                  aria-hidden="true"
                >
                  <span className="block h-full w-full rounded-full border border-zinc-400/50 bg-[radial-gradient(circle_at_35%_30%,#575957,#171817_70%)] shadow-inner" />
                </div>
                <button
                  type="button"
                  aria-label="Subir volumen"
                  onClick={() => setVolume((value) => Math.min(1, Math.round((value + 0.1) * 10) / 10))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-600 bg-zinc-800 text-sm text-zinc-300 transition hover:border-amber-300 hover:text-amber-200"
                >
                  +
                </button>
              </div>

              <audio
                key={selectedTrack.id}
                ref={audioRef}
                src={selectedTrack.audioSrc}
                preload="metadata"
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />

              <div className="mt-5">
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
                  className="h-1 w-full cursor-pointer accent-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                />
                <div className="mt-1 flex justify-between text-xs tabular-nums text-zinc-500">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => selectTrack(selectedIndex - 1)}
                  aria-label="Canción anterior"
                  className="rounded-lg border border-zinc-600 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-amber-300/60"
                >
                  |◀
                </button>
                <button
                  type="button"
                  onClick={togglePlayback}
                  disabled={!selectedTrack.audioSrc}
                  className="min-w-36 rounded-lg bg-amber-400 px-5 py-2.5 font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
                  aria-label={`${isPlaying ? 'Pausar' : 'Reproducir'} ${selectedTrack.title}`}
                >
                  {isPlaying ? '❚❚ Pausar' : '▶ Reproducir'}
                </button>
                <button
                  type="button"
                  onClick={stopPlayback}
                  disabled={!selectedTrack.audioSrc}
                  aria-label={`Detener ${selectedTrack.title}`}
                  className="rounded-lg border border-zinc-600 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-amber-300/60 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ■ Detener
                </button>
                <button
                  type="button"
                  onClick={() => selectTrack(selectedIndex + 1)}
                  aria-label="Canción siguiente"
                  className="rounded-lg border border-zinc-600 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-amber-300/60"
                >
                  ▶|
                </button>
              </div>

              {!selectedTrack.audioSrc && (
                <p className="mt-3 text-center text-xs text-zinc-500">
                  Audio próximamente · El reproductor está listo para tus enlaces.
                </p>
              )}
              {playbackError && <p role="alert" className="mt-3 text-center text-sm text-red-400">{playbackError}</p>}

              <a
                href={buyUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center rounded-lg border border-amber-400/40 px-4 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/10"
              >
                Comprar esta canción por WhatsApp
              </a>
              <p className="mt-2 text-center text-xs text-zinc-500">
                La entrega se coordina contigo una vez confirmado el pago.
              </p>
            </div>
          </div>

          <aside className="border-t border-white/10 bg-black/20 p-5 sm:p-7 lg:border-l lg:border-t-0">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-amber-300/70">Selección musical</p>
                <h3 className="mt-1 text-lg font-bold">Playlist</h3>
              </div>
              <span className="text-xs text-zinc-500">{TRACKS.length} temas</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {TRACKS.map((track, index) => {
                const isSelected = track.id === selectedTrack.id
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => selectTrack(index)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-amber-300/40 bg-amber-300/10'
                        : 'border-white/5 bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]'
                    }`}
                  >
                    <img
                      src={encodeURI(track.cover)}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded object-cover"
                      loading="lazy"
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-semibold ${isSelected ? 'text-amber-100' : 'text-zinc-200'}`}>
                        {track.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-zinc-500">{track.artist}</span>
                    </span>
                    <span className={`text-xs ${isSelected ? 'text-amber-300' : 'text-zinc-600'}`}>
                      {isSelected && isPlaying ? '♫' : String(index + 1).padStart(2, '0')}
                    </span>
                  </button>
                )
              })}
            </div>
          </aside>
        </div>
      </div>

      <style jsx>{`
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

function Speaker() {
  return (
    <div className="speaker-cone relative aspect-square w-full rounded-full border border-zinc-500/60 bg-[radial-gradient(circle,#202321_0%,#090a09_68%,#252826_70%,#090a09_76%)] shadow-[inset_0_0_12px_rgba(0,0,0,0.9),0_3px_8px_rgba(0,0,0,0.6)]">
      <span className="absolute inset-[18%] rounded-full border border-zinc-500/40 bg-[radial-gradient(circle,#101210_0%,#292c28_44%,#111_48%,#060606_72%)]" />
      <span className="absolute left-1/2 top-1/2 h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-500/40 bg-zinc-800" />
    </div>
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
  if (!Number.isFinite(seconds)) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}
