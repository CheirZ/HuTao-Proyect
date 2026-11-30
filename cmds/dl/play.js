import yts from 'yt-search'
import { getBuffer } from '#serialize'
import fetch from 'node-fetch'
import { spawn } from 'child_process'
import { promises as fs } from 'fs'
import { tmpdir } from 'os'
import path from 'path'

const toVoiceNote = async (inputBuffer) => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const inPath = path.join(tmpdir(), `ptt-in-${id}`)
  const outPath = path.join(tmpdir(), `ptt-out-${id}.ogg`)

  try {
    await fs.writeFile(inPath, inputBuffer)

    await new Promise((resolve, reject) => {
      const ff = spawn('ffmpeg', [
        '-y',
        '-i', inPath,
        '-vn',
        '-map_metadata', '-1',
        '-c:a', 'libopus',
        '-b:a', '64k',
        '-ar', '48000',
        '-ac', '1',
        '-application', 'voip',
        '-f', 'ogg',
        outPath
      ])

      let stderr = ''
      ff.stderr.on('data', chunk => { stderr += chunk.toString() })
      ff.on('error', reject)
      ff.on('close', code => {
        if (code === 0) resolve()
        else reject(new Error(`ffmpeg salió con código ${code}: ${stderr.slice(-300)}`))
      })
    })

    const output = await fs.readFile(outPath)
    if (!output.length) throw new Error('La conversión generó un archivo vacío')
    return output
  } finally {
    await fs.unlink(inPath).catch(() => {})
    await fs.unlink(outPath).catch(() => {})
  }
}

export default {
  command: ['play', 'mp3', 'ytmp3', 'ytaudio', 'playaudio'],
  category: 'downloader',
  run: async ({ msg, sock, args }) => {
    try {
      if (!args.length) {
        return msg.reply('《✧》Por favor, menciona el nombre o URL del video que deseas descargar')
      }

      const text = args.join(' ')
      const videoMatch = text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/)
      const query = videoMatch ? `https://youtu.be/${videoMatch[1]}` : text
      const searchResult = await yts(query)
      const video = videoMatch
        ? searchResult.videos?.find(item => item.videoId === videoMatch[1]) || searchResult.videos?.[0]
        : searchResult.videos?.[0]

      if (!video) {
        return msg.reply('《✧》 No se encontró información del video.')
      }

      const { title, author, timestamp: duration, views, url, image } = video
      const vistas = (views || 0).toLocaleString()
      const canal = author?.name || 'Desconocido'
      const thumbBuffer = image ? await getBuffer(image) : undefined

      const caption = `【　✿　】 _\u0060୨୧  Download\u0060 ───── *${title}*_

> _✐ \u0060Canal\u0060 ── ${canal}_
> _ⴵ \u0060Duración\u0060 ── ${duration || ''}_
> _✰ \u0060Vistas\u0060 ── ${vistas}_
> _🜸 \u0060Enlace\u0060 ── ${url}_

> _──  ִ    ۟  *¡Enviando audio, por favor espera!*_`

      await sock.sendMessage(msg.chat, { image: thumbBuffer, caption }, { quoted: msg })

      const endpoint = `${api.url2}/dl/ytmp3?url=${encodeURIComponent(url)}&key=${api.key2}`
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const result = await response.json()
      const downloadUrl = result?.data?.dl
      if (!result?.status || !downloadUrl) {
        return msg.reply('《✧》 No se pudo descargar el *audio*, intenta más tarde.')
      }

      const audioBuffer = await getBuffer(downloadUrl)

      let mensaje
      try {
        const voiceBuffer = await toVoiceNote(audioBuffer)
        mensaje = {
          audio: voiceBuffer,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true
        }
      } catch (convErr) {
        console.error('[play] Falló la conversión a nota de voz, se envía como audio normal:', convErr.message)
        mensaje = {
          audio: audioBuffer,
          mimetype: 'audio/mpeg',
          fileName: `${result.data.title || title}.mp3`
        }
      }

      await sock.sendMessage(msg.chat, mensaje, { quoted: msg })
    } catch (e) {
      await msg.reply(msgglobal)
    }
  }
}
