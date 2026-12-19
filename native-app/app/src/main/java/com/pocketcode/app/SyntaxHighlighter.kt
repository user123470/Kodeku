package com.pocketcode.app

import android.text.Spannable
import android.text.SpannableStringBuilder
import android.text.style.ForegroundColorSpan
import androidx.core.content.ContextCompat

object SyntaxHighlighter {

    // Color constants for different syntax elements
    private val keywordColor = 0xFF569CD6  // Blue
    private val stringColor = 0xFFCE9178   // Orange
    private val commentColor = #FF6A9955   // Green
    private val numberColor = 0xFFB5CEA8   // Light green
    private val operatorColor = 0xFFD4D4D4 // Light gray
    private val identifierColor = 0xFF9CDCFE // Light blue

    // JavaScript keywords
    private val jsKeywords = listOf(
        "abstract", "arguments", "await", "boolean", "break", "byte", "case", "catch",
        "char", "class", "const", "continue", "const", "debugger", "default", "delete",
        "do", "double", "else", "enum", "eval", "export", "extends", "false", "final",
        "finally", "float", "for", "function", "goto", "if", "implements", "import",
        "in", "instanceof", "int", "interface", "is", "let", "long", "native", "new",
        "null", "null", "package", "private", "protected", "public", "return", "short",
        "static", "super", "switch", "synchronized", "this", "throw", "throws", "transient",
        "true", "try", "typeof", "var", "void", "volatile", "while", "with", "yield"
    )

    // Python keywords
    private val pyKeywords = listOf(
        "False", "None", "True", "and", "as", "assert", "async", "await", "break",
        "class", "continue", "def", "del", "elif", "else", "except", "False",
        "finally", "for", "from", "global", "if", "import", "in", "is", "lambda",
        "nonlocal", "not", "None", "or", "pass", "raise", "return", "True", "try",
        "while", "with", "yield"
    )

    // HTML tags
    private val htmlTags = listOf(
        "html", "head", "body", "div", "span", "p", "a", "img", "link", "script",
        "style", "ul", "ol", "li", "table", "tr", "td", "th", "form", "input",
        "button", "select", "option", "textarea", "h1", "h2", "h3", "h4", "h5", "h6",
        "meta", "title", "base", "meta", "nav", "header", "footer", "section",
        "article", "aside", "figure", "figcaption", "main", "mark", "time",
        "data", "dl", "dt", "dd", "menu", "menuitem", "summary", "details", "dialog",
        "canvas", "svg", "audio", "video", "source", "track", "map", "area",
        "address", "bdo", "cite", "code", "dfn", "em", "i", "kbd", "mark", "q",
        "rp", "rt", "ruby", "s", "samp", "small", "sub", "sup", "time", "u",
        "var", "wbr", "abbr", "blockquote", "center", "del", "ins"
    )

    fun highlight(text: String, fileType: String): SpannableStringBuilder {
        val spannable = SpannableStringBuilder(text)

        when (fileType.lowercase()) {
            "js", "ts", "jsx", "tsx" -> highlightJs(spannable, text)
            "py" -> highlightPython(spannable, text)
            "html", "htm" -> highlightHtml(spannable, text)
            "css" -> highlightCss(spannable, text)
            "json" -> highlightJson(spannable, text)
        }

        return spannable
    }

    private fun highlightJs(spannable: SpannableStringBuilder, text: String) {
        val keywordRegex = Regex("\\b(${jsKeywords.join("|")})\\b")
        val stringRegex = Regex("(\"[^\"]*\"|'[^']*')")
        val commentRegex = Regex("//[^\n]*|/\\*[\\s\\S]*?\\*/")
        val numberRegex = Regex("\\b[0-9]+(\\.[0-9]+)?\\b")

        highlightPattern(spannable, keywordRegex, keywordColor)
        highlightPattern(spannable, stringRegex, stringColor)
        highlightPattern(spannable, commentRegex, commentColor)
        highlightPattern(spannable, numberRegex, numberColor)
    }

    private fun highlightPython(spannable: SpannableStringBuilder, text: String) {
        val keywordRegex = Regex("\\b(${pyKeywords.join("|")})\\b")
        val stringRegex = Regex("(\"[^\"]*\"|'[^']*')")
        val commentRegex = Regex("#[^\n]*")
        val numberRegex = Regex("\\b[0-9]+(\\.[0-9]+)?\\b")

        highlightPattern(spannable, keywordRegex, keywordColor)
        highlightPattern(spannable, stringRegex, stringColor)
        highlightPattern(spannable, commentRegex, commentColor)
        highlightPattern(spannable, numberRegex, numberColor)
    }

    private fun highlightHtml(spannable: SpannableStringBuilder, text: String) {
        val tagRegex = Regex("<[/]?([a-zA-Z][a-zA-Z0-9]*)[^>]*>")
        val attributeRegex = Regex("([a-zA-Z-]+)=\"([^\"]*)\"")

        highlightPattern(spannable, tagRegex, keywordColor)
        highlightPattern(spannable, attributeRegex, stringColor)
    }

    private fun highlightCss(spannable: SpannableStringBuilder, text: String) {
        val propertyRegex = Regex("([a-zA-Z-]+)\\s*:")
        val valueRegex = Regex(":\\s*([^;]+);")

        highlightPattern(spannable, propertyRegex, keywordColor)
        highlightPattern(spannable, valueRegex, stringColor)
    }

    private fun highlightJson(spannable: SpannableStringBuilder, text: String) {
        val keyRegex = Regex("\"([^\"]+)\"\\s*:")
        val stringRegex = Regex(":\"([^\"]*)\"")
        val numberRegex = Regex(":\\s*(\\d+)")

        highlightPattern(spannable, keyRegex, keywordColor)
        highlightPattern(spannable, stringRegex, stringColor)
        highlightPattern(spannable, numberRegex, numberColor)
    }

    private fun highlightPattern(spannable: SpannableStringBuilder, regex: Regex, color: Int) {
        val matcher = regex.matcher(spannable)
        while (matcher.find()) {
            spannable.setSpan(
                ForegroundColorSpan(color),
                matcher.start(),
                matcher.end(),
                Spannable.SPAN_EXCLUSIVE_EXCLUSIVE
            )
        }
    }
}
