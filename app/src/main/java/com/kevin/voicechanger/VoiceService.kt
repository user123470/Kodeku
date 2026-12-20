package com.kevin.voicechanger

import android.app.*
import android.content.Intent
import android.media.*
import android.os.IBinder

/** Live voice changer: mic -> Dsp -> speaker/headset. */
class VoiceService : Service() {
    companion object {
        const val SR = 44100
        val dsp = Dsp(SR)
        @Volatile var running = false
        @Volatile var level = 0f
    }

    private var th: Thread? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        if (i?.action == "STOP") { stop(); return START_NOT_STICKY }
        val ch = "vc"
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(ch, "Voice Changer", NotificationManager.IMPORTANCE_LOW))
        val stopPi = PendingIntent.getService(this, 0,
            Intent(this, VoiceService::class.java).setAction("STOP"), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, ch)
            .setContentTitle("Voice Changer aktif")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .addAction(Notification.Action.Builder(null, "Stop", stopPi).build())
            .build()
        startForeground(1, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        if (!running) startLoop()
        return START_NOT_STICKY
    }

    private fun startLoop() {
        running = true
        th = Thread {
            val minIn = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
            val minOut = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
            val rec = AudioRecord(MediaRecorder.AudioSource.MIC, SR, AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT, minIn * 2)
            val trk = AudioTrack.Builder()
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(AudioFormat.Builder().setSampleRate(SR)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
                .setBufferSizeInBytes(minOut).build()
            val b = ShortArray(512)
            rec.startRecording(); trk.play()
            while (running) {
                val r = rec.read(b, 0, b.size)
                if (r <= 0) continue
                var peak = 0f
                for (k in 0 until r) {
                    val y = dsp.process(b[k] / 32768f)
                    if (y > peak) peak = y
                    b[k] = (y * 32767f).toInt().toShort()
                }
                level = peak
                trk.write(b, 0, r)
            }
            rec.stop(); rec.release(); trk.stop(); trk.release()
        }.also { it.start() }
    }

    private fun stop() {
        running = false
        th?.join(500)
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() { running = false; super.onDestroy() }
}
