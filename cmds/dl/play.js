import yts from 'yt-search'
import { getBuffer } from '#serialize'
import fetch from 'node-fetch'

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

      const endpoint = `${api.url}/dl/ytmp3?url=${encodeURIComponent(url)}&key=${api.key}`
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const result = await response.json()
      const downloadUrl = result?.data?.dl
      if (!result?.status || !downloadUrl) {
        return msg.reply('《✧》 No se pudo descargar el *audio*, intenta más tarde.')
      }

      const audioBuffer = await getBuffer(downloadUrl)
      const mensaje = {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        fileName: `${result.data.title || title}.mp3`,
        ptt: true
      }

      await sock.sendMessage(msg.chat, mensaje, { quoted: msg })
    } catch (e) {
      await msg.reply(msgglobal)
    }
  }
}
