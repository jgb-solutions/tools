import { createFileRoute } from '@tanstack/react-router'
import { zipSync } from 'fflate'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FaBolt, FaCloudUploadAlt, FaDownload, FaFileArchive, FaLock, FaMapMarkerAlt, FaTimes, FaTrash, FaUserSecret } from 'react-icons/fa'
import { Faq, FeatureGrid, FieldLabel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import {
  formatBytes,
  MAX_DIMENSIONS,
  MAX_FILE_BYTES,
  MAX_FILES,
  outputFormatFor,
  outputName,
  percentChange,
  uniqueNames,
  type OutputChoice,
} from '@jgb/core/image-compress'
import { compressImage, type Compressed } from '@/lib/compress-image'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/image-compressor')({
  head: ({ match }) => toolSeo('image', match.context.i18n.locale),
  component: ImageCompressorPage,
})

type Settings = { format: OutputChoice; quality: number; maxDimension: number }

type Item = {
  id: string
  file: File
  status: 'working' | 'done' | 'error'
  result?: Compressed & { name: string; url: string }
  error?: string
}

const FORMATS: { value: OutputChoice; label: string }[] = [
  { value: 'keep', label: 'Keep format' },
  { value: 'webp', label: 'WebP (smallest)' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG (lossless)' },
]

let nextId = 0

function download(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}

function ImageCompressorPage() {
  const theme = toolById('image').theme
  const [items, setItems] = useState<Item[]>([])
  const [settings, setSettings] = useState<Settings>({ format: 'keep', quality: 75, maxDimension: 2560 })
  const [notice, setNotice] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [zipping, setZipping] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  // Bumped whenever settings change so in-flight work for old settings is dropped.
  const generation = useRef(0)
  const urls = useRef(new Set<string>())
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const run = useCallback(async (targets: Item[], s: Settings) => {
    const gen = generation.current
    for (const item of targets) {
      let update: Partial<Item>
      try {
        const format = outputFormatFor(s.format, item.file.type)
        const out = await compressImage(item.file, { format, quality: s.quality, maxDimension: s.maxDimension })
        const url = URL.createObjectURL(out.blob)
        urls.current.add(url)
        update = { status: 'done', result: { ...out, name: outputName(item.file.name, out.format), url }, error: undefined }
      } catch {
        update = {
          status: 'error',
          result: undefined,
          error: 'This image could not be read by your browser (HEIC and RAW photos usually can’t).',
        }
      }
      if (gen !== generation.current) {
        if (update.result) URL.revokeObjectURL(update.result.url)
        return
      }
      setItems((list) =>
        list.map((i) => {
          if (i.id !== item.id) return i
          if (i.result) {
            URL.revokeObjectURL(i.result.url)
            urls.current.delete(i.result.url)
          }
          return { ...i, ...update }
        }),
      )
    }
  }, [])

  // Re-run everything when settings change (slider changes are debounced).
  const settingsKey = `${settings.format}|${settings.quality}|${settings.maxDimension}`
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    const t = setTimeout(() => {
      generation.current++
      const reset = itemsRef.current.map((i) => ({ ...i, status: 'working' as const }))
      setItems(reset)
      void run(reset, settings)
    }, 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsKey, run])

  // Free every preview URL when leaving the page.
  useEffect(() => {
    const all = urls.current
    return () => all.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const addFiles = (files: FileList | File[]) => {
    const images = [...files].filter((f) => f.type.startsWith('image/'))
    const room = MAX_FILES - items.length
    const accepted = images.filter((f) => f.size <= MAX_FILE_BYTES).slice(0, Math.max(0, room))
    const skipped = [...files].length - accepted.length
    setNotice(skipped > 0 ? `${skipped} file${skipped === 1 ? '' : 's'} skipped — only images up to 50 MB, ${MAX_FILES} at a time.` : null)
    if (accepted.length === 0) return
    const fresh: Item[] = accepted.map((file) => ({ id: String(nextId++), file, status: 'working' }))
    setItems((list) => [...list, ...fresh])
    void run(fresh, settings)
    track('image', 'compress', outputFormatFor(settings.format, accepted[0].type))
  }

  const remove = (id: string) =>
    setItems((list) => {
      const gone = list.find((i) => i.id === id)
      if (gone?.result) URL.revokeObjectURL(gone.result.url)
      return list.filter((i) => i.id !== id)
    })

  const clearAll = () => {
    generation.current++
    items.forEach((i) => i.result && URL.revokeObjectURL(i.result.url))
    setItems([])
    setNotice(null)
  }

  const done = items.filter((i): i is Item & { result: NonNullable<Item['result']> } => i.status === 'done' && Boolean(i.result))
  const before = done.reduce((n, i) => n + i.file.size, 0)
  const after = done.reduce((n, i) => n + i.result.blob.size, 0)
  const working = items.some((i) => i.status === 'working')

  const downloadZip = async () => {
    setZipping(true)
    try {
      const names = uniqueNames(done.map((i) => i.result.name))
      const entries = await Promise.all(done.map(async (i, n) => [names[n], new Uint8Array(await i.result.blob.arrayBuffer())] as const))
      // Images are already compressed; storing them (level 0) is fastest and just as small.
      const zip = zipSync(Object.fromEntries(entries), { level: 0 })
      download(new Blob([zip], { type: 'application/zip' }), 'compressed-images.zip')
      track('image', 'download_zip')
    } finally {
      setZipping(false)
    }
  }

  return (
    <ToolPage tool="image">
      <div className="mx-auto max-w-4xl">
        <section
          aria-label="Compressor"
          className="rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(236,72,153,0.08)] md:p-6"
        >
          {/* Settings */}
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <FieldLabel htmlFor="img-format" accent={theme.accent}>
                Output format
              </FieldLabel>
              <select
                id="img-format"
                value={settings.format}
                onChange={(e) => setSettings((s) => ({ ...s, format: e.target.value as OutputChoice }))}
                className="select w-full border-white/10 bg-black/60 text-white"
              >
                {FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="img-quality" accent={theme.accent}>
                Quality: {settings.format === 'png' ? 'lossless' : `${settings.quality}%`}
              </FieldLabel>
              <input
                id="img-quality"
                type="range"
                min={10}
                max={100}
                step={5}
                value={settings.quality}
                disabled={settings.format === 'png'}
                onChange={(e) => setSettings((s) => ({ ...s, quality: Number(e.target.value) }))}
                className="range range-sm mt-3 w-full text-pink-400 disabled:opacity-40"
              />
            </div>
            <div>
              <FieldLabel htmlFor="img-max" accent={theme.accent}>
                Max size
              </FieldLabel>
              <select
                id="img-max"
                value={settings.maxDimension}
                onChange={(e) => setSettings((s) => ({ ...s, maxDimension: Number(e.target.value) }))}
                className="select w-full border-white/10 bg-black/60 text-white"
              >
                {MAX_DIMENSIONS.map((d) => (
                  <option key={d} value={d}>
                    {d ? `${d} px (longest side)` : 'Original size'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              addFiles(e.dataTransfer.files)
            }}
            className={`mt-6 rounded-3xl border-2 border-dashed transition-colors ${dragging ? 'border-pink-400 bg-pink-500/10' : 'border-white/15 bg-black/30'}`}
          >
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full flex-col items-center gap-3 px-6 py-10 text-center"
            >
              <FaCloudUploadAlt className="text-5xl text-pink-300" aria-hidden="true" />
              <span className="text-lg font-bold text-white">Drop images here or click to choose</span>
              <span className="text-sm text-slate-300">JPEG, PNG, WebP, GIF, AVIF · up to {MAX_FILES} at once</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="Choose images"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
          {notice && (
            <p role="status" className="mt-3 text-sm text-amber-300">
              {notice}
            </p>
          )}

          {/* Results */}
          {items.length > 0 && (
            <div className="mt-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-200" aria-live="polite">
                  {done.length > 0 ? (
                    <>
                      <span className="font-bold text-white">{formatBytes(before)}</span> →{' '}
                      <span className="font-bold text-white">{formatBytes(after)}</span>{' '}
                      <span className={after <= before ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'}>
                        ({percentChange(before, after)})
                      </span>
                    </>
                  ) : (
                    'Compressing…'
                  )}
                </p>
                <div className="flex gap-2">
                  {done.length > 1 && (
                    <button
                      type="button"
                      onClick={downloadZip}
                      disabled={working || zipping}
                      className="btn btn-sm border-0 bg-linear-to-r from-pink-600 to-fuchsia-700 text-white hover:from-pink-500 hover:to-fuchsia-600"
                    >
                      <FaFileArchive aria-hidden="true" /> Download all (ZIP)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAll}
                    className="btn btn-sm border border-white/15 bg-transparent text-slate-100 hover:bg-white/10"
                  >
                    <FaTrash aria-hidden="true" /> Clear
                  </button>
                </div>
              </div>

              <ul className="space-y-3" aria-label="Images">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-black">
                      {item.result && <img src={item.result.url} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-white">{item.result?.name ?? item.file.name}</div>
                      <div className="text-xs tabular-nums text-slate-300">
                        {item.status === 'working' && 'Compressing…'}
                        {item.status === 'error' && <span className="text-rose-300">{item.error}</span>}
                        {item.status === 'done' && item.result && (
                          <>
                            {formatBytes(item.file.size)} → {formatBytes(item.result.blob.size)}{' '}
                            <span
                              className={
                                item.result.blob.size <= item.file.size ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'
                              }
                            >
                              {percentChange(item.file.size, item.result.blob.size)}
                            </span>
                            <span className="text-slate-400">
                              {' '}
                              · {item.result.width}×{item.result.height}
                            </span>
                            {item.result.unsupported && (
                              <span className="block text-amber-300">Your browser can’t save WebP here, so this is a PNG.</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {item.result && (
                      <button
                        type="button"
                        onClick={() => download(item.result!.blob, item.result!.name)}
                        aria-label={`Download ${item.result.name}`}
                        className="btn btn-sm border-0 bg-linear-to-r from-pink-600 to-fuchsia-700 text-white hover:from-pink-500 hover:to-fuchsia-600"
                      >
                        <FaDownload aria-hidden="true" />
                        <span className="hidden sm:inline">Download</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="btn btn-ghost btn-sm btn-square text-slate-300 hover:text-white"
                    >
                      <FaTimes aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              {done.some((i) => i.result.blob.size > i.file.size) && (
                <p className="mt-3 pl-1 text-xs text-slate-400">
                  Some images got bigger — they were already well compressed. Try WebP, a lower quality or a smaller max size, or keep the
                  original.
                </p>
              )}
            </div>
          )}

          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
            <FaLock className="text-pink-400" aria-hidden="true" /> Compressed on your device — your images are never uploaded
          </p>
        </section>

        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaBolt, label: 'Fast', desc: 'Batch, right in your browser' },
            { icon: FaUserSecret, label: 'Private', desc: 'Nothing is uploaded' },
            { icon: FaMapMarkerAlt, label: 'Clean', desc: 'Removes GPS & camera data' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Are my photos uploaded?',
            a: 'No. Everything happens inside your browser with its built-in image tools. Your images never leave your device, which also makes it fast.',
          },
          {
            q: 'Which format should I pick?',
            a: 'WebP is usually the smallest and works in every modern browser — great for websites. JPEG is the safest for sharing and printing. PNG is lossless: best for screenshots and logos, but big for photos.',
          },
          {
            q: 'What quality should I use?',
            a: 'Around 70–80% looks the same as the original to most people while cutting the size a lot. For the web, also set a max size such as 1920 px — most photos are far larger than any screen.',
          },
          {
            q: 'Does it remove location data?',
            a: 'Yes. Compressed images are re-drawn from the pixels, so hidden details like GPS location, camera model and date taken are not copied into the new file. Photos are still rotated the right way.',
          },
        ]}
      />
    </ToolPage>
  )
}
