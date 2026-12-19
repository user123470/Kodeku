package com.pocketcode.app

import android.app.AlertDialog
import android.content.Context
import android.widget.EditText
import android.widget.TextView

class RunDialog(context: Context) {

    private val context: Context

    constructor(context: Context) {
        this.context = context
    }

    fun show(title: String, content: String, onRun: (String) -> Unit) {
        val input = EditText(context)
        input.text = content
        input.setSelection(input.text.length)

        AlertDialog.Builder(context)
            .setTitle(title)
            .setView(input)
            .setPositiveButton("Run") { _, _ ->
                onRun(input.text.toString())
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    fun showOutput(title: String, output: String) {
        val textView = TextView(context)
        textView.text = output
        textView.isTextSelectable = true
        textView.textSize = 14f

        AlertDialog.Builder(context)
            .setTitle(title)
            .setView(textView)
            .setPositiveButton("OK", null)
            .show()
    }
}
