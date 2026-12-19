package com.pocketcode.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AlertDialog
import androidx.core.content.ContextCompat
import androidx.core.view.GravityCompat
import androidx.drawerlayout.widget.DrawerLayout
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.navigation.NavigationView
import java.io.File
import java.util.*
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    // UI Components
    private lateinit var drawerLayout: DrawerLayout
    private lateinit var navigationView: NavigationView
    private lateinit var bottomNavigation: BottomNavigationView
    private lateinit var projectRecyclerView: RecyclerView
    private lateinit var editorText: androidx.appcompat.widget.AppCompatEditText

    // State
    private var currentFolderUri: Uri? = null
    private var currentFolderName: String = "No folder"
    private var currentFilePath: String? = null
    private var isDarkTheme: Boolean = true
    private val projectFiles: MutableList<FileItem> = mutableListOf()

    // Preferences
    private lateinit var sharedPreferences: SharedPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        sharedPreferences = getSharedPreferences("pocketcode_prefs", Context.MODE_PRIVATE)
        isDarkTheme = sharedPreferences.getBoolean("theme_dark", true)
        applyTheme()

        setupViews()
        setupBottomNavigation()
        setupDrawer()
        setupEditor()

        // Handle intent if opened from file picker
        val intent = intent
        if (Intent.ACTION_VIEW == intent.action) {
            intent.data?.let { uri ->
                openFolderUri(uri)
            }
        }
    }

    private fun setupViews() {
        drawerLayout = findViewById(R.id.drawerLayout)
        navigationView = findViewById(R.id.navigationView)
        bottomNavigation = findViewById(R.id.bottomNavigation)
        projectRecyclerView = findViewById(R.id.projectRecyclerView)
        editorText = findViewById(R.id.editorText)

        projectRecyclerView.layoutManager = LinearLayoutManager(this)
        projectRecyclerView.adapter = ProjectAdapter(projectFiles) { file ->
            openFile(file)
        }
    }

    private fun setupBottomNavigation() {
        bottomNavigation.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_files -> {
                    drawerLayout.openDrawer(GravityCompat.START)
                    true
                }
                R.id.nav_search -> {
                    showSearchDialog()
                    true
                }
                R.id.nav_run -> {
                    runCurrentFile()
                    true
                }
                R.id.nav_settings -> {
                    showSettingsDialog()
                    true
                }
                else -> false
            }
        }
    }

    private fun setupDrawer() {
        navigationView.setNavigationItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_open_folder -> {
                    openFolderPicker()
                    drawerLayout.closeDrawer(GravityCompat.START)
                    true
                }
                R.id.nav_new_file -> {
                    showNewFileDialog()
                    drawerLayout.closeDrawer(GravityCompat.START)
                    true
                }
                R.id.nav_new_folder -> {
                    showNewFolderDialog()
                    drawerLayout.closeDrawer(GravityCompat.START)
                    true
                }
                R.id.nav_close_folder -> {
                    closeFolder()
                    drawerLayout.closeDrawer(GravityCompat.START)
                    true
                }
                R.id.nav_theme -> {
                    toggleTheme()
                    drawerLayout.closeDrawer(GravityCompat.START)
                    true
                }
                else -> false
            }
        }
    }

    private fun setupEditor() {
        editorText.isFocusable = true
        editorText.isFocusableInTouchMode = true
        editorText.isCursorVisible = true
        editorText.setSingleLine(false)

        editorText.setOnFocusChangeListener { _, hasFocus ->
            if (hasFocus) {
                editorText.post {
                    if (currentFilePath != null) {
                        editorText.setSelection(editorText.text.length)
                    }
                }
            }
        }

        setupKeyBar()
    }

    private fun setupKeyBar() {
        val keyBar = findViewById<android.view.View>(R.id.key_bar)

        // Tab key
        findViewById<android.widget.Button>(R.id.key_tab).setOnClickListener {
            insertText("    ")
        }

        // Parens
        findViewById<android.widget.Button>(R.id.key_paren_open).setOnClickListener {
            insertText("(")
        }
        findViewById<android.widget.Button>(R.id.key_paren_close).setOnClickListener {
            insertText(")")
        }

        // Braces
        findViewById<android.widget.Button>(R.id.key_brace_open).setOnClickListener {
            insertText("{")
        }
        findViewById<android.widget.Button>(R.id.key_brace_close).setOnClickListener {
            insertText("}")
        }

        // Brackets
        findViewById<android.widget.Button>(R.id.key_bracket_open).setOnClickListener {
            insertText("[")
        }
        findViewById<android.widget.Button>(R.id.key_bracket_close).setOnClickListener {
            insertText("]")
        }

        // Quote
        findViewById<android.widget.Button>(R.id.key_quote).setOnClickListener {
            insertText("\"")
        }

        // Semicolon
        findViewById<android.widget.Button>(R.id.key_semicolon).setOnClickListener {
            insertText(";")
        }

        // Comma
        findViewById<android.widget.Button>(R.id.key_comma).setOnClickListener {
            insertText(",")
        }

        // Period
        findViewById<android.widget.Button>(R.id.key_period).setOnClickListener {
            insertText(".")
        }
    }

    private fun insertText(text: String) {
        val start = editorText.selectionStart
        val end = editorText.selectionEnd
        val currentText = editorText.text.toString()
        val newText = currentText.substring(0, start) + text + currentText.substring(end)
        editorText.text = newText
        editorText.setSelection(start + text.length)
    }

    private fun applyTheme() {
        val themeResId = if (isDarkTheme) R.style.Theme_PocketCode else R.style.Theme_PocketCode_Light
        setTheme(themeResId)

        val bgColor = if (isDarkTheme) {
            ContextCompat.getColor(this, R.color.darcula_bg)
        } else {
            ContextCompat.getColor(this, R.color.light_bg)
        }
        val textColor = if (isDarkTheme) {
            ContextCompat.getColor(this, R.color.darcula_fg)
        } else {
            ContextCompat.getColor(this, R.color.light_fg)
        }

        editorText.setTextColor(textColor)
        editorText.setBackgroundColor(bgColor)
        window.decorView.setBackgroundColor(bgColor)
    }

    private fun toggleTheme() {
        isDarkTheme = !isDarkTheme
        sharedPreferences.edit().putBoolean("theme_dark", isDarkTheme).apply()
        applyTheme()
        recreate()
    }

    // --- Folder Operations ---
    private fun openFolderPicker() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or
                Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(intent, REQUEST_OPEN_FOLDER)
    }

    private fun openFolderUri(uri: Uri) {
        contentResolver.takePersistableUriPermission(
            uri,
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        )
        currentFolderUri = uri
        currentFolderName = getFolderName(uri)
        sharedPreferences.edit().putString("last_folder_uri", uri.toString()).apply()
        loadProjectFiles()
        title = currentFolderName
        syncModeUI()
    }

    private fun getFolderName(uri: Uri): String {
        return try {
            val cursor = contentResolver.query(uri, null, null, null, null)
            cursor?.let {
                val displayNameIndex = it.getColumnIndex(android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME)
                if (displayNameIndex >= 0) {
                    it.moveToFirst()
                    it.getString(displayNameIndex)
                } else {
                    "Folder"
                }
                it.close()
            } ?: "Folder"
        } catch (e: Exception) {
            "Folder"
        }
    }

    private fun loadProjectFiles() {
        projectFiles.clear()
        currentFolderUri?.let { uri ->
            loadFolderContents(uri, "")
        }
        projectRecyclerView.adapter?.notifyDataSetChanged()
    }

    private fun loadFolderContents(treeUri: Uri, parentPath: String) {
        val documentUri = android.provider.DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentPath)
        val cursor = contentResolver.query(
            documentUri,
            arrayOf(
                android.provider.DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                android.provider.DocumentsContract.Document.COLUMN_MIME_TYPE
            ),
            null, null, null
        )

        cursor?.use { cursor ->
            while (cursor.moveToNext()) {
                val docId = cursor.getString(cursor.getColumnIndex(
                    android.provider.DocumentsContract.Document.COLUMN_DOCUMENT_ID)) ?: ""
                val displayName = cursor.getString(cursor.getColumnIndex(
                    android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME)) ?: ""
                val mimeType = cursor.getString(cursor.getColumnIndex(
                    android.provider.DocumentsContract.Document.COLUMN_MIME_TYPE)) ?: ""

                val isDir = mimeType == android.provider.DocumentsContract.Document.MIME_TYPE_DIR
                val path = if (parentPath.isEmpty()) displayName else "$parentPath/$displayName"

                projectFiles.add(FileItem(displayName, isDir, docId, path))

                if (isDir) {
                    loadFolderContents(treeUri, path)
                }
            }
        }
    }

    private fun openFile(file: FileItem) {
        if (file.isDir) {
            return
        }

        currentFilePath = file.path
        title = file.name

        thread {
            val content = readFileFromUri(currentFolderUri!!, file.documentId)
            runOnUiThread {
                editorText.text = content
                editorText.setSelection(editorText.text.length)
                applySyntaxHighlighting(file.name)
                syncModeUI()
            }
        }
    }

    private fun readFileFromUri(treeUri: Uri, docId: String): String {
        val docUri = android.provider.DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
        return contentResolver.openInputStream(docUri)?.use { input ->
            input.bufferedReader().use { reader ->
                reader.readText()
            }
        } ?: ""
    }

    private fun syncModeUI() {
        val hasFolder = currentFolderUri != null
        val hasFile = currentFilePath != null

        bottomNavigation.menu.findItem(R.id.nav_run).isEnabled = hasFile

        title = if (hasFile) currentFilePath?.let { it.substringAfterLast("/") } else currentFolderName
    }

    private fun closeFolder() {
        currentFolderUri = null
        currentFolderName = "No folder"
        currentFilePath = null
        projectFiles.clear()
        projectRecyclerView.adapter?.notifyDataSetChanged()
        editorText.text = ""
        title = "Pocket Code"
        sharedPreferences.edit().remove("last_folder_uri").apply()
        syncModeUI()
    }

    // --- File Operations ---
    private fun runCurrentFile() {
        currentFilePath ?: return
        val content = editorText.text.toString()
        val fileName = currentFilePath?.substringAfterLast("/") ?: "file"

        val runDialog = RunDialog(this)

        when {
            fileName.endsWith(".js") || fileName.endsWith(".ts") || fileName.endsWith(".jsx") ||
                fileName.endsWith(".tsx") -> {
                runDialog.show("Run JavaScript", content) { code ->
                    runJavaScript(code)
                }
            }
            fileName.endsWith(".py") -> {
                runDialog.show("Run Python", content) { code ->
                    runPython(code)
                }
            }
            fileName.endsWith(".html") -> {
                runDialog.show("Run HTML", content) { code ->
                    runHtml(code)
                }
            }
            else -> {
                Toast.makeText(this, "Run not supported for this file type", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun saveCurrentFile() {
        currentFilePath ?: return
        val content = editorText.text.toString()

        thread {
            val docId = findDocIdByPath(currentFilePath!!)
            if (docId != null) {
                writeFileToUri(currentFolderUri!!, docId, content)
                runOnUiThread {
                    Toast.makeText(this, "Saved", Toast.LENGTH_SHORT).show()
                }
            } else {
                runOnUiThread {
                    Toast.makeText(this, "Save failed: file not found", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun findDocIdByPath(path: String): String? {
        return projectFiles.firstOrNull { it.path == path }?.documentId
    }

    private fun writeFileToUri(treeUri: Uri, docId: String, content: String) {
        val docUri = android.provider.DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
        contentResolver.openOutputStream(docUri)?.use { output ->
            output.write(content.toByteArray())
        }
    }

    // --- Dialogs ---
    private fun showNewFileDialog() {
        AlertDialog.Builder(this)
            .setTitle("New File")
            .setView(
                EditText(this).apply {
                    setHint("Enter file name (e.g., main.js)")
                }
            ).run { dialog ->
                val editText = findViewById<EditText>(R.id.editText)
                setPositiveButton("Create") { _, _ ->
                    val name = editText.text.toString().trim()
                    if (name.isNotEmpty()) {
                        createNewFile(name)
                    }
                }
                setNegativeButton("Cancel", null)
                show()
            }
    }

    private fun createNewFile(name: String) {
        currentFolderUri ?: return

        val docId = createDocument(currentFolderUri!!, name, false)
        if (docId != null) {
            val path = if (currentFolderName == "No folder") name else "$currentFolderName/$name"
            projectFiles.add(FileItem(name, false, docId, path))
            projectRecyclerView.adapter?.notifyDataSetChanged()
            openFile(FileItem(name, false, docId, path))
        } else {
            Toast.makeText(this, "Failed to create file", Toast.LENGTH_SHORT).show()
        }
    }

    private fun createDocument(treeUri: Uri, name: String, isDir: Boolean): String? {
        val mimeType = if (isDir) {
            android.provider.DocumentsContract.Document.MIME_TYPE_DIR
        } else {
            "*/*"
        }
        return try {
            val createdUri = android.provider.DocumentsContract.createDocument(
                contentResolver,
                android.provider.DocumentsContract.buildDocumentUriUsingTree(treeUri, ""),
                mimeType,
                name
            )
            android.provider.DocumentsContract.getDocumentId(createdUri)
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    private fun showSearchDialog() {
        AlertDialog.Builder(this)
            .setTitle("Search")
            .setMessage("Search feature coming soon")
            .setPositiveButton("OK", null)
            .show()
    }

    private fun showSettingsDialog() {
        AlertDialog.Builder(this)
            .setTitle("Settings")
            .setItems(arrayOf("Theme: ${if (isDarkTheme) "Dark" else "Light"}", "Clear Recent Projects")) { _, which ->
                when (which) {
                    0 -> toggleTheme()
                    1 -> sharedPreferences.edit().remove("last_folder_uri").apply()
                }
            }
            .show()
    }

    private fun showNewFolderDialog() {
        AlertDialog.Builder(this)
            .setTitle("New Folder")
            .setView(
                EditText(this).apply {
                    setHint("Enter folder name")
                }
            ).run { dialog ->
                val editText = findViewById<EditText>(R.id.editText)
                setPositiveButton("Create") { _, _ ->
                    val name = editText.text.toString().trim()
                    if (name.isNotEmpty()) {
                        createNewFolder(name)
                    }
                }
                setNegativeButton("Cancel", null)
                show()
            }
    }

    private fun createNewFolder(name: String) {
        currentFolderUri ?: return

        val docId = createDocument(currentFolderUri!!, name, true)
        if (docId != null) {
            val path = if (currentFolderName == "No folder") name else "$currentFolderName/$name"
            projectFiles.add(FileItem(name, true, docId, path))
            projectRecyclerView.adapter?.notifyDataSetChanged()
        } else {
            Toast.makeText(this, "Failed to create folder", Toast.LENGTH_SHORT).show()
        }
    }

    private fun runJavaScript(code: String) {
        RunDialog(this).showOutput("JavaScript Output", """
Executing JavaScript:
====================
$code

Note: JavaScript execution requires Node.js installation via Termux.
Install Termux, then: npm install -g javascript
        """.trimIndent())
    }

    private fun runPython(code: String) {
        RunDialog(this).showOutput("Python Output", """
Executing Python:
==================
$code

Note: Python execution requires Python installation via Termux.
Install Termux, then: pkg install python
        """.trimIndent())
    }

    private fun runHtml(code: String) {
        RunDialog(this).showOutput("HTML Preview", """
<html>
<head><title>Preview</title></head>
<body>
<h1>HTML Preview</h1>
<pre>${code}</pre>
</body>
</html>

Note: HTML preview requires WebView integration.
        """.trimIndent())
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_OPEN_FOLDER && resultCode == Activity.RESULT_OK) {
            data?.data?.let { uri ->
                openFolderUri(uri)
            }
        }
    }

    companion object {
        private const val REQUEST_OPEN_FOLDER = 1001
    }
}

// Data class for project files
data class FileItem(
    val name: String,
    val isDir: Boolean,
    val documentId: String,
    val path: String
)

// Adapter for project files tree
class ProjectAdapter(
    private val items: List<FileItem>,
    private val onClick: (FileItem) -> Unit
) : RecyclerView.Adapter<ProjectAdapter.ViewHolder>() {

    class ViewHolder(itemView: android.view.View) : RecyclerView.ViewHolder(itemView) {
        val nameText: android.widget.TextView = itemView.findViewById(R.id.fileNameText)
        val iconText: android.widget.TextView = itemView.findViewById(R.id.fileIconText)
    }

    override fun onCreateViewHolder(parent: android.view.ViewGroup, viewType: Int): ViewHolder {
        val view = android.view.LayoutInflater.from(parent.context)
            .inflate(R.layout.item_file, parent, false)
        return ViewHolder(view)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        val item = items[position]
        holder.nameText.text = item.name
        holder.iconText.text = if (item.isDir) "📁" else "📄"
        holder.itemView.setOnClickListener { onClick(item) }
    }

    override fun getItemCount(): Int = items.size
}
