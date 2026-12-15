/*
 * SONAVIA · Sonido, imagen y libertad.
 * 2026 (C) Xavier Z.P. Todos los derechos reservados.
 *
 * Servidor HTTP mínimo, solo en 127.0.0.1 (no accesible desde la red).
 * - Sirve la app web empaquetada en assets/www.
 * - Sirve la música y los vídeos de las carpetas autorizadas, con soporte de
 *   saltos (Range) para poder avanzar y retroceder.
 */
package com.xavierzp.sonavia;

import android.content.ContentResolver;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class LocalServer extends Thread {
    private static final int BASE_PORT = 47831;
    private static final String[] MEDIA = {
            "mp3", "m4a", "aac", "flac", "ogg", "oga", "opus", "wav", "weba", "wma", "aiff", "aif", "alac", "mka",
            "mp4", "m4v", "mkv", "webm", "mov", "ogv", "avi", "3gp", "ts", "m2ts", "wmv", "mpg", "mpeg"
    };

    private final Context ctx;
    private final CountDownLatch ready = new CountDownLatch(1);
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private ServerSocket socket;
    private int port = BASE_PORT;
    final String token;

    LocalServer(Context context) {
        ctx = context;
        setDaemon(true);
        setName("sonavia-http");
        SharedPreferences p = context.getSharedPreferences("sonavia", Context.MODE_PRIVATE);
        String t = p.getString("token", null);
        if (t == null) {
            t = UUID.randomUUID().toString().replace("-", "");
            p.edit().putString("token", t).apply();
        }
        token = t;
    }

    String baseUrl() {
        try { ready.await(3, TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
        return "http://127.0.0.1:" + port;
    }

    static boolean isWanted(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.matches("(cover|folder|front|album|albumart|portada|caratula|carátula)\\.(jpe?g|png|webp)")) return true;
        int k = n.lastIndexOf('.');
        if (k < 0) return false;
        String ext = n.substring(k + 1);
        for (String e : MEDIA) if (e.equals(ext)) return true;
        return false;
    }

    @Override
    public void run() {
        // Siempre el mismo puerto: así la biblioteca guardada (IndexedDB) se conserva entre aperturas.
        for (int i = 0; i < 10 && socket == null; i++) {
            try {
                socket = new ServerSocket(BASE_PORT + i, 50, InetAddress.getByName("127.0.0.1"));
                port = BASE_PORT + i;
            } catch (IOException ignored) { }
        }
        ready.countDown();
        if (socket == null) return;
        while (true) {
            try {
                final Socket s = socket.accept();
                pool.execute(() -> handle(s));
            } catch (IOException e) {
                return;
            }
        }
    }

    private void handle(Socket s) {
        try (Socket sock = s) {
            sock.setSoTimeout(30000);
            InputStream in = new BufferedInputStream(sock.getInputStream());
            String requestLine = readLine(in);
            if (requestLine == null) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String target = parts[1];
            String range = null;
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int c = line.indexOf(':');
                if (c > 0 && line.substring(0, c).trim().equalsIgnoreCase("range")) range = line.substring(c + 1).trim();
            }
            OutputStream out = new BufferedOutputStream(sock.getOutputStream(), 65536);
            boolean head = "HEAD".equals(method);
            if (!"GET".equals(method) && !head) {
                text(out, 405, "Method Not Allowed", "Método no permitido");
            } else {
                Uri u = Uri.parse("http://127.0.0.1" + target);
                String path = u.getPath();
                if ("/media".equals(path)) serveMedia(out, u.getQueryParameter("t"), u.getQueryParameter("u"), range, head);
                else serveAsset(out, path, head);
            }
            out.flush();
        } catch (Exception ignored) { }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) != -1) {
            if (c == '\n') break;
            if (c != '\r') b.write(c);
            if (b.size() > 16384) break;
        }
        if (c == -1 && b.size() == 0) return null;
        return new String(b.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static String mimeOf(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html; charset=utf-8";
        if (p.endsWith(".js")) return "text/javascript; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".m4a")) return "audio/mp4";
        if (p.endsWith(".flac")) return "audio/flac";
        if (p.endsWith(".ogg") || p.endsWith(".oga") || p.endsWith(".opus")) return "audio/ogg";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".mp4") || p.endsWith(".m4v")) return "video/mp4";
        if (p.endsWith(".webm")) return "video/webm";
        if (p.endsWith(".mkv")) return "video/x-matroska";
        if (p.endsWith(".mov")) return "video/quicktime";
        return "application/octet-stream";
    }

    private void serveAsset(OutputStream out, String path, boolean head) throws IOException {
        if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
        if (path.contains("..")) { text(out, 403, "Forbidden", "Prohibido"); return; }
        byte[] data;
        try (InputStream is = ctx.getAssets().open("www" + path)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) != -1) b.write(buf, 0, n);
            data = b.toByteArray();
        } catch (IOException e) {
            text(out, 404, "Not Found", "No encontrado");
            return;
        }
        String h = "HTTP/1.1 200 OK\r\n"
                + "Content-Type: " + mimeOf(path) + "\r\n"
                + "Content-Length: " + data.length + "\r\n"
                + "Cache-Control: no-cache\r\n"
                + "X-Content-Type-Options: nosniff\r\n"
                + "Connection: close\r\n\r\n";
        out.write(h.getBytes(StandardCharsets.ISO_8859_1));
        if (!head) out.write(data);
    }

    /** Solo se sirven archivos que estén dentro de una carpeta que el usuario autorizó. */
    private boolean isAllowed(String uri) {
        for (UriPermission p : ctx.getContentResolver().getPersistedUriPermissions()) {
            if (p.isReadPermission() && uri.startsWith(p.getUri().toString())) return true;
        }
        return false;
    }

    private void serveMedia(OutputStream out, String tok, String uriStr, String range, boolean head) throws IOException {
        if (tok == null || !tok.equals(token) || uriStr == null || !isAllowed(uriStr)) {
            text(out, 403, "Forbidden", "Prohibido");
            return;
        }
        Uri uri = Uri.parse(uriStr);
        ContentResolver cr = ctx.getContentResolver();
        AssetFileDescriptor afd;
        try {
            afd = cr.openAssetFileDescriptor(uri, "r");
        } catch (Exception e) {
            afd = null;
        }
        if (afd == null) { text(out, 404, "Not Found", "No encontrado"); return; }
        try (AssetFileDescriptor a = afd; FileInputStream fis = a.createInputStream()) {
            long offset = a.getStartOffset();
            long len = a.getLength();
            if (len < 0) len = fis.getChannel().size() - offset;
            long start = 0, end = len - 1;
            boolean partial = false;
            if (range != null && range.startsWith("bytes=")) {
                String r = range.substring(6);
                int comma = r.indexOf(',');
                if (comma >= 0) r = r.substring(0, comma);
                int dash = r.indexOf('-');
                if (dash >= 0) {
                    String a1 = r.substring(0, dash).trim(), b1 = r.substring(dash + 1).trim();
                    try {
                        if (a1.isEmpty()) {
                            start = Math.max(0, len - Long.parseLong(b1));
                        } else {
                            start = Long.parseLong(a1);
                            if (!b1.isEmpty()) end = Math.min(Long.parseLong(b1), len - 1);
                        }
                        partial = true;
                    } catch (NumberFormatException ignored) { }
                }
                if (start >= len || start > end) {
                    String h = "HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + len + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
                    out.write(h.getBytes(StandardCharsets.ISO_8859_1));
                    return;
                }
            }
            long count = end - start + 1;
            String type = cr.getType(uri);
            if (type == null || type.isEmpty()) type = mimeOf(uriStr);
            StringBuilder h = new StringBuilder();
            h.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            h.append("Content-Type: ").append(type).append("\r\n");
            h.append("Content-Length: ").append(count).append("\r\n");
            h.append("Accept-Ranges: bytes\r\n");
            if (partial) h.append("Content-Range: bytes ").append(start).append('-').append(end).append('/').append(len).append("\r\n");
            h.append("Cache-Control: no-store\r\nConnection: close\r\n\r\n");
            out.write(h.toString().getBytes(StandardCharsets.ISO_8859_1));
            if (head) return;
            fis.getChannel().position(offset + start);
            byte[] buf = new byte[65536];
            long remaining = count;
            while (remaining > 0) {
                int n = fis.read(buf, 0, (int) Math.min(buf.length, remaining));
                if (n < 0) break;
                out.write(buf, 0, n);
                remaining -= n;
            }
        }
    }

    private static void text(OutputStream out, int code, String reason, String body) throws IOException {
        byte[] b = body.getBytes(StandardCharsets.UTF_8);
        String h = "HTTP/1.1 " + code + " " + reason + "\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: " + b.length + "\r\nConnection: close\r\n\r\n";
        out.write(h.getBytes(StandardCharsets.ISO_8859_1));
        out.write(b);
    }
}
