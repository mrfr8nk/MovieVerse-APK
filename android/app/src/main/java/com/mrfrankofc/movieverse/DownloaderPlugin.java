package com.mrfrankofc.movieverse;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Own downloader: follows redirects itself, uses up to 6 parallel connections when the server supports
 * Range requests, and writes straight into the public Downloads/MovieVerse folder.
 */
@CapacitorPlugin(name = "Downloader")
public class DownloaderPlugin extends Plugin {

    private static final int SEGMENTS = 6;
    private static final String UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";

    private final Map<String, Job> jobs = new ConcurrentHashMap<>();
    private final AtomicInteger seq = new AtomicInteger(1);
    private final ExecutorService pool = Executors.newCachedThreadPool();

    private static class Job {
        volatile String state = "pending";
        final AtomicLong downloaded = new AtomicLong(0);
        volatile long total = 0;
        volatile String error = "";
        volatile String uri = "";
        volatile boolean cancelled = false;
        Uri outUri;
        File outFile;
    }

    private static class Probe {
        final String url; final long total; final boolean ranges;
        Probe(String url, long total, boolean ranges) { this.url = url; this.total = total; this.ranges = ranges; }
    }

    @PluginMethod
    public void start(PluginCall call) {
        final String url = call.getString("url");
        final String name = call.getString("fileName", "video.mp4");
        if (url == null || url.isEmpty()) { call.reject("Missing url"); return; }
        final String id = seq.getAndIncrement() + "-" + System.currentTimeMillis();
        final Job job = new Job();
        jobs.put(id, job);
        pool.execute(new Runnable() { @Override public void run() { runJob(job, url, name); } });
        JSObject o = new JSObject();
        o.put("id", id);
        call.resolve(o);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSArray out = new JSArray();
        try {
            JSONArray ids = call.getArray("ids", new JSArray());
            for (int i = 0; i < ids.length(); i++) {
                String id = String.valueOf(ids.get(i));
                Job j = jobs.get(id);
                JSObject o = new JSObject();
                o.put("id", id);
                if (j == null) {
                    o.put("state", "missing");
                } else {
                    o.put("state", j.state);
                    o.put("downloaded", j.downloaded.get());
                    o.put("total", j.total);
                    o.put("error", j.error);
                    o.put("uri", j.uri);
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
        Job j = jobs.get(call.getString("id", ""));
        if (j != null) j.cancelled = true;
        call.resolve();
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            String u = call.getString("uri", "");
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(Uri.parse(u), "video/*");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No app can open this file");
        }
    }

    // ───────────────────────── worker ─────────────────────────

    private void runJob(final Job job, String url, String fileName) {
        FileChannel ch = null;
        ParcelFileDescriptor.AutoCloseOutputStream pOut = null;
        RandomAccessFile raf = null;
        Context ctx = getContext();
        try {
            job.state = "running";
            final Probe p = probe(url);
            job.total = p.total > 0 ? p.total : 0;

            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime(fileName));
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MovieVerse");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                ContentResolver cr = ctx.getContentResolver();
                job.outUri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (job.outUri == null) throw new IOException("Could not create the file in Downloads");
                ParcelFileDescriptor pfd = cr.openFileDescriptor(job.outUri, "rw");
                if (pfd == null) throw new IOException("Could not open the file for writing");
                pOut = new ParcelFileDescriptor.AutoCloseOutputStream(pfd);
                ch = pOut.getChannel();
            } else {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "MovieVerse");
                if (!dir.exists() && !dir.mkdirs()) throw new IOException("Storage permission needed");
                job.outFile = new File(dir, fileName);
                raf = new RandomAccessFile(job.outFile, "rw");
                ch = raf.getChannel();
            }

            final FileChannel fch = ch;
            if (p.ranges && p.total > 8L * 1024 * 1024) {
                long seg = (p.total + SEGMENTS - 1) / SEGMENTS;
                List<Future<?>> fs = new ArrayList<>();
                for (int i = 0; i < SEGMENTS; i++) {
                    final long start = i * seg;
                    final long end = Math.min(p.total - 1, start + seg - 1);
                    if (start > end) break;
                    fs.add(pool.submit(new Runnable() {
                        @Override public void run() {
                            try { segment(job, p.url, fch, start, end); }
                            catch (IOException e) { throw new RuntimeException(e); }
                        }
                    }));
                }
                try {
                    for (Future<?> f : fs) f.get();
                } catch (ExecutionException e) {
                    job.cancelled = true; // stop sibling segments
                    Throwable c = e.getCause();
                    throw new IOException(c != null && c.getMessage() != null ? c.getMessage() : "Download interrupted");
                }
            } else {
                segment(job, p.url, fch, 0, p.total > 0 ? p.total - 1 : -1);
            }

            if (job.cancelled) throw new IOException("Cancelled");
            ch.close();
            ch = null;
            if (pOut != null) { pOut = null; }
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v2 = new ContentValues();
                v2.put(MediaStore.MediaColumns.IS_PENDING, 0);
                ctx.getContentResolver().update(job.outUri, v2, null, null);
                job.uri = job.outUri.toString();
            } else {
                MediaScannerConnection.scanFile(ctx, new String[]{job.outFile.getAbsolutePath()}, null, null);
                job.uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", job.outFile).toString();
            }
            if (job.total <= 0) job.total = job.downloaded.get();
            job.state = "done";
        } catch (Exception e) {
            boolean was = job.cancelled && "Cancelled".equals(String.valueOf(e.getMessage()));
            job.state = was ? "cancelled" : "failed";
            job.error = e.getMessage() == null ? "Download failed" : e.getMessage();
            try { if (ch != null) ch.close(); } catch (Exception ignored) { }
            try {
                if (job.outUri != null) ctx.getContentResolver().delete(job.outUri, null, null);
                if (job.outFile != null) job.outFile.delete();
            } catch (Exception ignored) { }
        }
    }

    private void segment(Job job, String url, FileChannel ch, long start, long end) throws IOException {
        long pos = start;
        int tries = 0;
        byte[] buf = new byte[64 * 1024];
        while (!job.cancelled) {
            HttpURLConnection c = null;
            try {
                c = connect(url);
                if (end >= 0 || pos > 0) c.setRequestProperty("Range", "bytes=" + pos + "-" + (end >= 0 ? String.valueOf(end) : ""));
                int code = c.getResponseCode();
                if (code != 200 && code != 206) throw new IOException("Server replied " + code);
                if (pos > 0 && code == 200) throw new IOException("Server does not allow resuming");
                InputStream in = c.getInputStream();
                int r;
                while (!job.cancelled && (r = in.read(buf)) > 0) {
                    long want = end >= 0 ? Math.min((long) r, end - pos + 1) : r;
                    if (want <= 0) break;
                    ByteBuffer bb = ByteBuffer.wrap(buf, 0, (int) want);
                    long wp = pos;
                    while (bb.hasRemaining()) wp += ch.write(bb, wp);
                    pos += want;
                    job.downloaded.addAndGet(want);
                    if (end >= 0 && pos > end) break;
                }
                in.close();
                if (job.cancelled) return;
                if (end < 0 || pos > end) return;
                throw new IOException("Connection closed early");
            } catch (IOException e) {
                if (job.cancelled || ++tries > 4) throw e;
                try { Thread.sleep(800L * tries); } catch (InterruptedException ie) { throw new IOException("Interrupted"); }
            } finally {
                if (c != null) c.disconnect();
            }
        }
    }

    /** Resolves redirects (including http↔https) and finds the size / range support. */
    private Probe probe(String url) throws IOException {
        String cur = url;
        for (int hop = 0; hop < 8; hop++) {
            HttpURLConnection c = connect(cur);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Range", "bytes=0-0");
            try {
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location");
                    if (loc == null) throw new IOException("Bad redirect from server");
                    cur = new URL(new URL(cur), loc).toString();
                    continue;
                }
                if (code == 206) {
                    long total = -1;
                    String cr = c.getHeaderField("Content-Range");
                    if (cr != null) {
                        int s = cr.lastIndexOf('/');
                        if (s >= 0) { try { total = Long.parseLong(cr.substring(s + 1).trim()); } catch (NumberFormatException ignored) { } }
                    }
                    return new Probe(cur, total, total > 0);
                }
                if (code == 200) return new Probe(cur, c.getContentLengthLong(), false);
                throw new IOException("Server replied " + code);
            } finally {
                c.disconnect();
            }
        }
        throw new IOException("Too many redirects");
    }

    private HttpURLConnection connect(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", UA);
        c.setRequestProperty("Accept", "*/*");
        c.setRequestProperty("Accept-Encoding", "identity");
        return c;
    }

    private static String mime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".mkv")) return "video/x-matroska";
        if (n.endsWith(".webm")) return "video/webm";
        return "video/mp4";
    }
}
