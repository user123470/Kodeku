package com.kevin.voicechanger

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.*
import rikka.shizuku.Shizuku

class MainActivity : Activity() {
    private lateinit var status: TextView
    private lateinit var log: TextView
    private lateinit var level: ProgressBar
    private val ai = AiClient()
    private var aiRec = false
    private val ui = android.os.Handler(android.os.Looper.getMainLooper())

    // nama, pitch, ringHz, echo
    private val presets = listOf(
        Triple("Normal", 1.0f, 0f), Triple("Pria → Wanita", 1.45f, 0f),
        Triple("Wanita → Pria", 0.72f, 0f), Triple("Chipmunk", 1.8f, 0f),
        Triple("Monster", 0.6f, 28f), Triple("Robot", 1.0f, 55f), Triple("Echo", 1.0f, 0f)
    )

    private val permListener = Shizuku.OnRequestPermissionResultListener { _, _ -> ui.post { refresh() } }

    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.POST_NOTIFICATIONS), 1)
        try { Shizuku.addRequestPermissionResultListener(permListener) } catch (_: Throwable) {}

        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(32, 48, 32, 32) }
        val sv = ScrollView(this).apply { addView(root) }
        setContentView(sv)

        fun tv(t: String, sz: Float = 15f) = TextView(this).apply { text = t; textSize = sz; setPadding(0, 16, 0, 4) }
        fun btn(t: String, a: () -> Unit) = Button(this).apply { text = t; setOnClickListener { a() } }

        root.addView(tv("Voice Changer", 24f))

        // ---- Shizuku ----
        root.addView(tv("SHIZUKU", 13f))
        status = tv("")
        root.addView(status)
        root.addView(btn("Izinkan Shizuku") {
            if (!ShizukuHelper.running()) toast("Buka Shizuku & start dulu (Wireless debugging)")
            else if (!ShizukuHelper.granted()) ShizukuHelper.request(100) else toast("Sudah diizinkan")
        })
        root.addView(btn("Setup otomatis (izin + background)") {
            if (!ShizukuHelper.granted()) { toast("Izinkan Shizuku dulu"); return@btn }
            Thread { val r = try { ShizukuHelper.setup(packageName) } catch (e: Throwable) { "Gagal: ${e.message}" }
                ui.post { log.text = r } }.start()
        })
        log = tv("", 12f); root.addView(log)

        // ---- Live ----
        root.addView(tv("LIVE (EFEK + REAL-TIME MIC) — pakai headset", 13f))
        val sp = Spinner(this)
        sp.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, presets.map { it.first })
        root.addView(sp)
        val pitchTxt = tv("Pitch: 1.00x"); root.addView(pitchTxt)
        val seek = SeekBar(this).apply { max = 150; progress = 50 }   // 0.5x..2.0x
        root.addView(seek)
        val echo = CheckBox(this).apply { text = "Echo" }; root.addView(echo)

        fun applyPitch(p: Float) { VoiceService.dsp.pitch = p; pitchTxt.text = "Pitch: %.2fx".format(p) }
        seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(b: SeekBar?, v: Int, u: Boolean) { if (u) applyPitch(0.5f + v / 100f) }
            override fun onStartTrackingTouch(b: SeekBar?) {}
            override fun onStopTrackingTouch(b: SeekBar?) {}
        })
        echo.setOnCheckedChangeListener { _, c -> VoiceService.dsp.echo = c }
        sp.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(p: AdapterView<*>?, v: View?, i: Int, id: Long) {
                val (name, pitch, ring) = presets[i]
                VoiceService.dsp.ringHz = ring
                applyPitch(pitch); seek.progress = ((pitch - 0.5f) * 100).toInt()
                echo.isChecked = name == "Echo"
            }
            override fun onNothingSelected(p: AdapterView<*>?) {}
        }

        val toggle = btn("Mulai Live") {}
        toggle.setOnClickListener {
            if (VoiceService.running) {
                startService(Intent(this, VoiceService::class.java).setAction("STOP")); toggle.text = "Mulai Live"
            } else {
                startForegroundService(Intent(this, VoiceService::class.java)); toggle.text = "Stop Live"
            }
        }
        root.addView(toggle)
        level = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100 }
        root.addView(level)

        // ---- AI ----
        root.addView(tv("MODE AI (server RVC / so-vits)", 13f))
        val prefs = getSharedPreferences("vc", MODE_PRIVATE)
        val url = EditText(this).apply { hint = "http://IP-server:8000/convert"; setText(prefs.getString("url", "")) }
        root.addView(url)
        val aiBtn = btn("Rekam") {}
        aiBtn.setOnClickListener {
            if (!aiRec) {
                if (VoiceService.running) { toast("Stop Live dulu"); return@setOnClickListener }
                aiRec = true; ai.startRecord(); aiBtn.text = "Stop & Konversi"
            } else {
                aiRec = false; aiBtn.text = "Rekam"
                prefs.edit().putString("url", url.text.toString()).apply()
                Thread { val r = ai.stopAndConvert(url.text.toString().trim()); ui.post { toast(r) } }.start()
            }
        }
        root.addView(aiBtn)

        refresh()
        ui.post(object : Runnable {
            override fun run() { level.progress = (VoiceService.level * 100).toInt(); ui.postDelayed(this, 80) }
        })
    }

    private fun refresh() {
        val r = ShizukuHelper.running(); val g = ShizukuHelper.granted()
        status.text = when { !r -> "Shizuku belum jalan"; !g -> "Shizuku jalan, belum diizinkan"; else -> "Shizuku siap ✔" }
        status.setTextColor(if (r && g) Color.parseColor("#1B8E3E") else Color.parseColor("#B3261E"))
    }

    private fun toast(t: String) = Toast.makeText(this, t, Toast.LENGTH_SHORT).show()
    override fun onResume() { super.onResume(); refresh() }
    override fun onDestroy() {
        try { Shizuku.removeRequestPermissionResultListener(permListener) } catch (_: Throwable) {}
        super.onDestroy()
    }
}
