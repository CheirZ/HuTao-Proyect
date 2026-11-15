import ytsearch from "yt-search"
import axios from "axios"

export default {
  command: ["play", "mp3", "ytmp3", "ytaudio", "playaudio"],
  category: "downloader",
  run: async (client, m, args) => {
    try {
      if (!args[0]) {import
        return m.reply("《✧》Por favor, menciona el nombre o URL del video que deseas descargar")
      }

      const text = args.join(" ")
      const searchResult = await ytsearch(text)
      if (!searchResult.videos || !searchResult.videos.length) {
        return m.reply("《✧》 No se encontró información del video.")
      }

      const video = searchResult.videos[0]
      const { title, author, timestamp: duration, views, url, image } = video
      const vistas = (views || 0).toLocaleString()
      const canal = author?.name || author || "Desconocido"

      const thumbBuffer = (await axios.get(image, { responseType: "arraybuffer" })).data

      const caption = `【　✿　】 _\`୨୧  Download\` ───── *${title}*_

> _✐ \`Canal\` ── ${canal}_
> _ⴵ \`Duración\` ── ${duration || ""}_
> _✰ \`Vistas\` ── ${vistas}_
> _🜸 \`Enlace\` ── ${url}_

> _──  ִ    ۟  *¡Enviando audio, por favor espera!*_`

      await client.sendMessage(m.chat, { image: thumbBuffer, caption }, { quoted: m })

      const dlEndpoint = `${api.url2}/dl/ytmp3?url=${encodeURIComponent(url)}&key=${api.key2}`
      const resDl = await axios.get(dlEndpoint)
      const data = resDl.data

      if (!data?.status || !data.data?.dl) {
        return m.reply("《✧》 No se pudo descargar el *audio*, intenta más tarde.")
      }

      const audioBuffer = (await axios.get(data.data.dl, { responseType: "arraybuffer" })).data

      const mensaje = {
        document: audioBuffer,
        mimetype: "audio/mpeg",
        fileName: `${data.data.title || title}.mp3`,
        jpegThumbnail: thumbBuffer
      }

      await client.sendMessage(m.chat, mensaje, { quoted: m })
    } catch (e) {
      await m.reply(msgglobal + e)
    }
  }
}
