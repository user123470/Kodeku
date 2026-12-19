package com.pocketcode.app

import android.os.Bundle
import android.view.View
import android.widget.CompoundButton
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.switchmaterial.SwitchMaterial

class SettingsActivity : AppCompatActivity() {

    private lateinit var sharedPreferences: android.content.SharedPreferences

    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_settings)

        sharedPreferences = getSharedPreferences("pocketcode_prefs", MODE_PRIVATE)

        val themeSwitch = findViewById<SwitchMaterial>(R.id.theme_switch)
        val isDark = sharedPreferences.getBoolean("theme_dark", true)
        themeSwitch.isChecked = isDarkTheme

        themeSwitch.setOnCheckedChangeListener { _, isChecked ->
            isDarkTheme = isChecked
            sharedPreferences.edit().putBoolean("theme_dark", isChecked).apply()
            recreate()
        }
    }
}
