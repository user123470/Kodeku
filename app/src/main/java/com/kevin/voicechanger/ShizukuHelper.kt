package com.kevin.voicechanger

import android.content.pm.PackageManager
import rikka.shizuku.Shizuku

object ShizukuHelper {
    fun running() = try { Shizuku.pingBinder() } catch (e: Throwable) { false }
    fun granted() = try { Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED } catch (e: Throwable) { false }
    fun request(code: Int) = Shizuku.requestPermission(code)

    /** Jalankan perintah shell lewat Shizuku (newProcess bersifat private di API 13). */
    fun sh(cmd: String): String {
        val m = Shizuku::class.java.getDeclaredMethod(
            "newProcess", Array<String>::class.java, Array<String>::class.java, String::class.java)
        m.isAccessible = true
        val p = m.invoke(null, arrayOf("sh", "-c", cmd), null, null) as Process
        val out = p.inputStream.bufferedReader().readText() + p.errorStream.bufferedReader().readText()
        p.waitFor()
        return out.trim()
    }

    /** Beri izin & kebal baterai supaya mic tetap hidup di background / app lain. */
    fun setup(pkg: String): String {
        val cmds = listOf(
            "pm grant $pkg android.permission.RECORD_AUDIO",
            "pm grant $pkg android.permission.POST_NOTIFICATIONS",
            "appops set $pkg RECORD_AUDIO allow",
            "appops set $pkg RUN_IN_BACKGROUND allow",
            "appops set $pkg RUN_ANY_IN_BACKGROUND allow",
            "dumpsys deviceidle whitelist +$pkg"
        )
        return cmds.joinToString("\n") { "$ ${it.substringAfter(' ')}: " + sh(it).ifEmpty { "ok" } }
    }
}
