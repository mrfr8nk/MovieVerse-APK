package com.mrfrankofc.movieverse;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

/** Saves files to the phone's public Downloads/MovieVerse folder using the system DownloadManager (fast, resumable, notification). */
@CapacitorPlugin(name = "Downloader")
public class DownloaderPlugin extends Plugin {

    private DownloadManager dm() {
        return (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
    }

    @PluginMethod
    public void start(PluginCall call) {
        String url = call.getString("url");
        String name = call.getString("fileName", "video.mp4");
        if (url == null || url.isEmpty()) { call.reject("Missing url"); return; }
        try {
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
            r.setTitle(name);
            r.setDescription("MovieVerse");
            r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setAllowedOverMetered(true);
            r.setAllowedOverRoaming(true);
            r.addRequestHeader("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36");
            r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "MovieVerse/" + name);
            long id = dm().enqueue(r);
            JSObject o = new JSObject();
            o.put("id", String.valueOf(id));
            call.resolve(o);
        } catch (Exception e) {
            call.reject("Could not start download");
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSArray out = new JSArray();
        try {
            JSONArray ids = call.getArray("ids", new JSArray());
            for (int i = 0; i < ids.length(); i++) {
                String sid = String.valueOf(ids.get(i));
                long id = Long.parseLong(sid);
                JSObject o = new JSObject();
                o.put("id", sid);
                o.put("state", "missing");
                Cursor c = dm().query(new DownloadManager.Query().setFilterById(id));
                if (c != null) {
                    try {
                        if (c.moveToFirst()) {
                            int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                            long got = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                            long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                            String state = "running";
                            if (st == DownloadManager.STATUS_SUCCESSFUL) state = "done";
                            else if (st == DownloadManager.STATUS_FAILED) state = "failed";
                            else if (st == DownloadManager.STATUS_PAUSED) state = "paused";
                            else if (st == DownloadManager.STATUS_PENDING) state = "pending";
                            o.put("state", state);
                            o.put("downloaded", got);
                            o.put("total", total);
                        }
                    } finally {
                        c.close();
                    }
                }
                out.put(o);
            }
        } catch (Exception ignored) { }
        JSObject res = new JSObject();
        res.put("items", out);
        call.resolve(res);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        try { dm().remove(Long.parseLong(call.getString("id", "0"))); } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            long id = Long.parseLong(call.getString("id", "0"));
            Uri uri = dm().getUriForDownloadedFile(id);
            if (uri == null) { call.reject("File not found"); return; }
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "video/*");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No app can open this file");
        }
    }
}
