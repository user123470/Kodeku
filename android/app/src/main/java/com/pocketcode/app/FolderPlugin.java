package com.pocketcode.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.webkit.MimeTypeMap;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileWriter;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

import androidx.core.content.FileProvider;

/**
 * Folder access through the Storage Access Framework.
 * The user picks a tree once; the permission is persisted and the tree URI is kept in
 * SharedPreferences so it survives restarts. All other calls take SAF document ids.
 */
@CapacitorPlugin(name = "Folder")
public class FolderPlugin extends Plugin {

    private static final String PREFS = "pocket_folder";
    private static final String KEY_TREE = "tree";
    private static final int PERSIST_FLAGS =
            Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    private ContentResolver cr() { return getContext().getContentResolver(); }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private Uri treeUri() {
        String s = prefs().getString(KEY_TREE, null);
        return s == null ? null : Uri.parse(s);
    }

    private Uri requireTree(PluginCall call) {
        Uri tree = treeUri();
        if (tree == null) call.reject("No folder opened");
        return tree;
    }

    private String requireId(PluginCall call) {
        String id = call.getString("id");
        if (id == null) call.reject("Missing id");
        return id;
    }

    private Uri docUri(Uri tree, String id) {
        return DocumentsContract.buildDocumentUriUsingTree(tree, id);
    }

    /** Reads name/dir/mtime/size for one document. */
    private JSObject entryOf(Uri tree, Uri doc) {
        JSObject o = new JSObject();
        try {
            o.put("id", DocumentsContract.getDocumentId(doc));
            Cursor c = cr().query(doc, new String[]{
                    Document.COLUMN_DISPLAY_NAME,
                    Document.COLUMN_MIME_TYPE,
                    Document.COLUMN_LAST_MODIFIED,
                    Document.COLUMN_SIZE
            }, null, null, null);
            if (c != null) {
                try {
                    if (c.moveToFirst()) {
                        o.put("name", c.getString(0));
                        o.put("dir", Document.MIME_TYPE_DIR.equals(c.getString(1)));
                        o.put("mtime", c.isNull(2) ? 0 : c.getLong(2));
                        o.put("size", c.isNull(3) ? 0 : c.getLong(3));
                    }
                } finally {
                    c.close();
                }
            }
        } catch (Exception ignored) {
        }
        return o;
    }

    private JSObject statDoc(Uri tree, String id) {
        return entryOf(tree, docUri(tree, id));
    }

    private static String mimeFor(String name) {
        int dot = name.lastIndexOf('.');
        if (dot >= 0) {
            String ext = name.substring(dot + 1).toLowerCase();
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            if (mime != null) return mime;
        }
        return "text/plain";
    }

    @PluginMethod
    public void pick(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(PERSIST_FLAGS
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        startActivityForResult(call, intent, "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("Cancelled");
            return;
        }
        Uri uri = data.getData();
        try {
            cr().takePersistableUriPermission(uri, data.getFlags() & PERSIST_FLAGS);
        } catch (Exception ignored) {
            // Some providers do not persist; access still works for this session.
        }
        prefs().edit().putString(KEY_TREE, uri.toString()).apply();
        String rootId = DocumentsContract.getTreeDocumentId(uri);
        JSObject info = entryOf(uri, DocumentsContract.buildDocumentUriUsingTree(uri, rootId));
        info.put("id", rootId);
        call.resolve(info);
    }

    @PluginMethod
    public void current(PluginCall call) {
        Uri tree = treeUri();
        if (tree == null) {
            call.resolve();
            return;
        }
        try {
            String rootId = DocumentsContract.getTreeDocumentId(tree);
            // Touch the provider so a revoked grant fails here rather than on first use.
            Cursor c = cr().query(
                    DocumentsContract.buildChildDocumentsUriUsingTree(tree, rootId),
                    new String[]{Document.COLUMN_DOCUMENT_ID}, null, null, null);
            if (c != null) c.close();
            JSObject info = entryOf(tree, DocumentsContract.buildDocumentUriUsingTree(tree, rootId));
            info.put("id", rootId);
            call.resolve(info);
        } catch (Exception e) {
            prefs().edit().remove(KEY_TREE).apply();
            call.resolve();
        }
    }

    @PluginMethod
    public void forget(PluginCall call) {
        prefs().edit().remove(KEY_TREE).apply();
        call.resolve();
    }

    @PluginMethod
    public void list(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = call.getString("id", DocumentsContract.getTreeDocumentId(tree));
        JSArray out = new JSArray();
        try {
            Cursor c = cr().query(
                    DocumentsContract.buildChildDocumentsUriUsingTree(tree, id),
                    new String[]{
                            Document.COLUMN_DOCUMENT_ID,
                            Document.COLUMN_DISPLAY_NAME,
                            Document.COLUMN_MIME_TYPE,
                            Document.COLUMN_LAST_MODIFIED,
                            Document.COLUMN_SIZE
                    }, null, null, null);
            if (c != null) {
                try {
                    while (c.moveToNext()) {
                        JSObject e = new JSObject();
                        e.put("id", c.getString(0));
                        e.put("name", c.getString(1));
                        e.put("dir", Document.MIME_TYPE_DIR.equals(c.getString(2)));
                        e.put("mtime", c.isNull(3) ? 0 : c.getLong(3));
                        e.put("size", c.isNull(4) ? 0 : c.getLong(4));
                        out.put(e);
                    }
                } finally {
                    c.close();
                }
            }
        } catch (Exception e) {
            call.reject(e.getMessage());
            return;
        }
        JSObject r = new JSObject();
        r.put("files", out);
        call.resolve(r);
    }

    @PluginMethod
    public void read(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        if (id == null) return;
        try (InputStream in = cr().openInputStream(docUri(tree, id))) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while (in != null && (n = in.read(buf)) != -1) bo.write(buf, 0, n);
            JSObject r = statDoc(tree, id);
            r.put("data", bo.toString("UTF-8"));
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        if (id == null) return;
        String data = call.getString("data", "");
        try (OutputStream os = cr().openOutputStream(docUri(tree, id), "wt")) {
            if (os == null) throw new Exception("Could not open file for writing");
            os.write(data.getBytes(StandardCharsets.UTF_8));
            os.flush();
        } catch (Exception e) {
            call.reject(e.getMessage());
            return;
        }
        call.resolve(statDoc(tree, id));
    }

    @PluginMethod
    public void stat(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        if (id == null) return;
        call.resolve(statDoc(tree, id));
    }

    @PluginMethod
    public void create(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String parentId = call.getString("parentId");
        String name = call.getString("name");
        boolean dir = Boolean.TRUE.equals(call.getBoolean("dir", false));
        if (parentId == null || name == null || name.isEmpty()) {
            call.reject("Missing parentId or name");
            return;
        }
        try {
            Uri created = DocumentsContract.createDocument(
                    cr(), docUri(tree, parentId),
                    dir ? Document.MIME_TYPE_DIR : mimeFor(name), name);
            if (created == null) {
                call.reject("Could not create " + name);
                return;
            }
            JSObject r = entryOf(tree, created);
            r.put("id", DocumentsContract.getDocumentId(created));
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        if (id == null) return;
        try {
            DocumentsContract.deleteDocument(cr(), docUri(tree, id));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void rename(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        String name = call.getString("name");
        if (id == null || name == null) return;
        try {
            Uri renamed = DocumentsContract.renameDocument(cr(), docUri(tree, id), name);
            if (renamed == null) {
                call.reject("Could not rename");
                return;
            }
            JSObject r = entryOf(tree, renamed);
            r.put("id", DocumentsContract.getDocumentId(renamed));
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Write the inline HTML preview to a cache file and open it in the system browser via FileProvider. */
    @PluginMethod
    public void openHtmlInBrowser(PluginCall call) {
        String html = call.getString("html");
        if (html == null) { call.reject("Missing html"); return; }
        try {
            File cacheDir = getContext().getCacheDir();
            File file = new File(cacheDir, "pocket-preview-" + System.currentTimeMillis() + ".html");
            try (FileWriter fw = new FileWriter(file, StandardCharsets.UTF_8)) {
                fw.write(html);
            }
            String authority = getContext().getPackageName() + ".fileprovider";
            Uri contentUri = FileProvider.getUriForFile(getContext(), authority, file);
            Intent intent = new Intent(Intent.ACTION_VIEW, contentUri);
            intent.setType("text/html");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            Intent chooser = Intent.createChooser(intent, "Open in");
            getContext().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void move(PluginCall call) {
        Uri tree = requireTree(call);
        if (tree == null) return;
        String id = requireId(call);
        String srcParentId = call.getString("srcParentId");
        String targetParentId = call.getString("targetParentId");
        if (id == null || srcParentId == null || targetParentId == null) return;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) {
            call.reject("Move needs Android 7 or newer");
            return;
        }
        try {
            DocumentsContract.moveDocument(cr(),
                    docUri(tree, id),
                    docUri(tree, srcParentId),
                    docUri(tree, targetParentId));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }
}
