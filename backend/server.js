import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

console.log(process.env.TMDB_BEARER);

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

const PORT = Number(process.env.PORT || 4000);
const TMDB_BEARER = process.env.TMDB_BEARER;

if (!TMDB_BEARER) {
  console.error("❌ Missing TMDB_BEARER in .env");
  process.exit(1);
}

const TMDB_BASE = "https://api.themoviedb.org/3";

function tmdbHeaders() {
  return {
    accept: "application/json",
    Authorization: `Bearer ${TMDB_BEARER}`,
  };
}

async function tmdbFetch(path) {
  const res = await fetch(`${TMDB_BASE}${path}`, {
    method: "GET",
    headers: tmdbHeaders(),
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const msg = data?.status_message || data?.message || res.statusText;
    const err = new Error(msg);
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return data;
}

app.get("/api/movies", async (req, res) => {
  try {
    const pageRaw = req.query.page ?? "1";
    const pageNum = Math.trunc(Number(pageRaw));
    const safePage = Math.max(1, Math.min(Number.isFinite(pageNum) ? pageNum : 1, 500));

    const query =
      `/discover/movie?include_adult=false&include_video=false&language=fr-FR` +
      `&page=${safePage}&sort_by=popularity.desc`;

    const data = await tmdbFetch(query);

    res.json({
      results: data?.results ?? [],
      total_pages: Math.min(data?.total_pages ?? 1, 500),
      page: safePage,
    });
  } catch (err) {
    res.status(err.status || 500).json({
      message: err.message || "Internal server error",
      details: err.details || null,
    });
  }
});

let genresCache = { value: null, expiresAt: 0 };

app.get("/api/genres", async (_req, res) => {
  try {
    const now = Date.now();
    if (genresCache.value && now < genresCache.expiresAt) {
      return res.json(genresCache.value);
    }

    const data = await tmdbFetch("/genre/movie/list?language=en");
    const payload = { genres: data?.genres ?? [] };

    genresCache = {
      value: payload,
      expiresAt: now + 60 * 60 * 1000,
    };

    res.json(payload);
  } catch (err) {
    res.status(err.status || 500).json({
      message: err.message || "Internal server error",
      details: err.details || null,
    });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`);
});
