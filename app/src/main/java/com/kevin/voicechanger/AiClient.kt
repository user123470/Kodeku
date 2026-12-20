package com.kevin.voicechanger

import android.media.*
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

/** Mode AI: rekam -> kirim WAV ke server (RVC/so-vits) -> putar hasil WAV. */
class AiClient {
    private val sr = VoiceService.SR
    private var rec: AudioRecord? = null
    private var th: Thread? = null
    @Volatile private var recording = false
    private val pcm = ByteArrayOutputStream()

    fun startRecord() {
        pcm.reset(); recording = true
        val min = AudioRecord.getMinBufferSize(sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val r = AudioRecord(MediaRecorder.AudioSource.MIC, sr, AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT, min * 2)
        rec = r
        th = Thread {
            val b = ByteArray(min)
            r.startRecording()
            while (recording) { val n = r.read(b, 0, b.size); if (n > 0) pcm.write(b, 0, n) }
            r.stop(); r.release()
        }.also { it.start() }
    }

    /** Stop rekam, kirim ke server, putar hasil. Panggil dari thread background. */
    fun stopAndConvert(url: String): String {
        recording = false; th?.join()
        val data = pcm.toByteArray()
        if (data.isEmpty()) return "Rekaman kosong"
        return try {
            val c = URL(url).openConnection() as HttpURLConnection
            c.requestMethod = "POST"; c.doOutput = true
            c.connectTimeout = 15000; c.readTimeout = 120000
            c.setRequestProperty("Content-Type", "audio/wav")
            c.outputStream.use { it.write(wav(data)) }
            if (c.responseCode != 200) return "Server error ${c.responseCode}"
            val out = c.inputStream.use { it.readBytes() }
            play(out.copyOfRange(44.coerceAtMost(out.size), out.size))
            "Selesai"
        } catch (e: Exception) { "Gagal: ${e.message}" }
    }

    private fun play(p: ByteArray) {
        val t = AudioTrack.Builder()
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(sr)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
            .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(p.size).build()
        t.write(p, 0, p.size); t.play()
        Thread.sleep(p.size * 1000L / (sr * 2) + 200); t.release()
    }

    private fun wav(p: ByteArray): ByteArray {
        val o = ByteArrayOutputStream()
        fun i(v: Int) = o.write(byteArrayOf(v.toByte(), (v shr 8).toByte(), (v shr 16).toByte(), (v shr 24).toByte()))
        fun s(v: Int) = o.write(byteArrayOf(v.toByte(), (v shr 8).toByte()))
        o.write("RIFF".toByteArray()); i(36 + p.size); o.write("WAVEfmt ".toByteArray())
        i(16); s(1); s(1); i(sr); i(sr * 2); s(2); s(16)
        o.write("data".toByteArray()); i(p.size); o.write(p)
        return o.toByteArray()
    }
}
