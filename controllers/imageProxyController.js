const ALLOWED_IMAGE_HOSTS = new Set([
  "img.komiku.org",
  "cdn.komiku.org",
  "thumbnail.komiku.org",
]);

function parseAllowedImageUrl(rawUrl) {
  if (!rawUrl) return null;

  try {
    const url = new URL(rawUrl);
    const isAllowedProtocol = url.protocol === "https:" || url.protocol === "http:";
    const isAllowedHost = ALLOWED_IMAGE_HOSTS.has(url.hostname);

    return isAllowedProtocol && isAllowedHost ? url : null;
  } catch {
    return null;
  }
}

const getImageProxy = async (req, res) => {
  const targetUrl = parseAllowedImageUrl(req.query.url);

  if (!targetUrl) {
    return res.status(400).json({
      error: "URL gambar tidak valid atau host tidak diizinkan.",
    });
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        Referer: "https://komiku.org/",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36",
      },
    });

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: "Gagal mengambil gambar dari sumber.",
        detail: `Sumber gambar membalas status ${upstream.status}.`,
      });
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return res.status(502).json({
        error: "Sumber tidak membalas konten gambar.",
      });
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    const contentLength = upstream.headers.get("content-length");

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800");
    if (contentLength) res.setHeader("Content-Length", contentLength);

    return res.end(buffer);
  } catch (err) {
    console.error("Error proxy gambar:", err);
    return res.status(500).json({
      error: "Gagal memproses proxy gambar.",
      detail: err.message,
    });
  }
};

module.exports = { getImageProxy };
