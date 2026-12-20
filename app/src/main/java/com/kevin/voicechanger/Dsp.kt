package com.kevin.voicechanger

import kotlin.math.PI
import kotlin.math.sin

/** Pitch shifter (delay-line, 2 tap) + ring mod (robot) + echo. */
class Dsp(private val sr: Int) {
    @Volatile var pitch = 1f
    @Volatile var ringHz = 0f
    @Volatile var echo = false

    private val w = (sr * 0.04f).toInt()          // window ~40ms
    private val n = w * 4
    private val buf = FloatArray(n)
    private var wi = 0
    private var d = 0f
    private var t = 0.0

    private val eLen = (sr * 0.28f).toInt()
    private val eBuf = FloatArray(eLen)
    private var ei = 0

    private fun tap(dd: Float): Float {
        var p = wi - dd
        while (p < 0) p += n
        val i = p.toInt()
        val f = p - i
        return buf[i % n] * (1 - f) + buf[(i + 1) % n] * f
    }

    private fun g(dd: Float): Float {
        val s = sin(PI * dd / w).toFloat()
        return s * s
    }

    fun process(x: Float): Float {
        buf[wi] = x
        d += 1f - pitch
        if (d < 0) d += w
        if (d >= w) d -= w
        val d2 = (d + w / 2f) % w
        var y = tap(d) * g(d) + tap(d2) * g(d2)
        wi = (wi + 1) % n

        if (ringHz > 0f) {
            t += ringHz / sr
            if (t > 1.0) t -= 1.0
            y *= (0.35f + 0.65f * sin(2 * PI * t).toFloat())
        }
        if (echo) {
            val e = eBuf[ei]
            eBuf[ei] = y + e * 0.4f
            ei = (ei + 1) % eLen
            y += e * 0.6f
        }
        return y.coerceIn(-1f, 1f)
    }
}
