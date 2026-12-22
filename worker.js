
const COOKIE_NAME = "mr_admin_session";
const SESSION_DURATION = 8 * 60 * 60;

function encodeBase64URL(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64URL(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  return atob(padded);
}

async function signSession(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );

  return encodeBase64URL(
    String.fromCharCode(...new Uint8Array(signature))
  );
}

async function verifySession(request, secret) {
  if (!secret) return false;

  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(
    /(?:^|;\s*)mr_admin_session=([^;]+)/
  );

  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;

  try {
    const expected = await signSession(payload, secret);

    if (signature !== expected) return false;

    const session = JSON.parse(decodeBase64URL(payload));

    return session.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    const authenticated = await verifySession(
      request,
      env.SESSION_SECRET
    );

    // ADMIN LOGIN
    if (path === "/api/login" && method === "POST") {
      if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
        return json({ error: "Login configuration missing" }, 503);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid request" }, 400);
      }

      if (
        typeof body.password !== "string" ||
        body.password !== env.ADMIN_PASSWORD
      ) {
        return json({ error: "Invalid login" }, 401);
      }

      const payload = encodeBase64URL(JSON.stringify({
        exp: Math.floor(Date.now() / 1000) + SESSION_DURATION
      }));

      const signature = await signSession(
        payload,
        env.SESSION_SECRET
      );

      return json(
        { success: true },
        200,
        {
          "Set-Cookie":
            COOKIE_NAME + "=" + payload + "." + signature +
            "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" +
            SESSION_DURATION
        }
      );
    }

    // ADMIN LOGOUT
    if (path === "/api/logout" && method === "POST") {
      return json(
        { success: true },
        200,
        {
          "Set-Cookie":
            COOKIE_NAME +
            "=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      );
    }

    // PROTECT ADMIN FILES
    if (
      ["/admin.html", "/admin.js", "/admin.css"].includes(path) &&
      !authenticated
    ) {
      return Response.redirect(
        new URL("/login.html", url),
        302
      );
    }

    // HEALTH CHECK
    if (path === "/api/health") {
      return json({
        status: "online",
        adminPasswordConfigured: Boolean(env.ADMIN_PASSWORD),
        sessionSecretConfigured: Boolean(env.SESSION_SECRET)
      });
    }

    // GET ARTICLES
    if (path === "/api/articles" && method === "GET") {
      if (!env.DB) {
        return json({ error: "Database unavailable" }, 503);
      }

      const result = authenticated
        ? await env.DB.prepare(
            "SELECT * FROM articles ORDER BY created_at DESC"
          ).all()
        : await env.DB.prepare(
            "SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC"
          ).all();

      return json({ articles: result.results });
    }

    // SAVE NEW ARTICLE
    if (path === "/api/articles" && method === "POST") {
      if (!authenticated) {
        return json({ error: "Authentication required" }, 401);
      }

      let article;

      try {
        article = await request.json();
      } catch {
        return json({ error: "Invalid request" }, 400);
      }

      const {
        title,
        slug,
        category,
        image,
        seoDescription,
        content,
        status
      } = article;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.length > 200 ||
        typeof slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
        typeof content !== "string" ||
        !content.trim() ||
        content.length > 100000 ||
        !["draft", "published"].includes(status)
      ) {
        return json({ error: "Invalid article details" }, 400);
      }

      if (!env.DB) {
        return json({ error: "Database unavailable" }, 503);
      }

      try {
        await env.DB.prepare(`
          INSERT INTO articles (
            title,
            slug,
            category,
            image_url,
            seo_description,
            content,
            status,
            updated_at,
            published_at
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            CURRENT_TIMESTAMP,
            CASE WHEN ? = 'published'
              THEN CURRENT_TIMESTAMP
              ELSE NULL
            END
          )
        `).bind(
          title.trim(),
          slug,
          String(category || "News").slice(0, 80),
          typeof image === "string" ? image.slice(0, 2000) : "",
          typeof seoDescription === "string"
            ? seoDescription.slice(0, 320)
            : "",
          content,
          status,
          status
        ).run();

        return json({ success: true });

      } catch {
        return json({
          error: "Could not save article. The slug may already exist."
        }, 409);
      }
    }

    // PUBLISH EXISTING DRAFT
    const publishMatch = path.match(
      /^\/api\/articles\/([0-9]+)\/publish$/
    );

    if (publishMatch && method === "POST") {
      if (!authenticated) {
        return json({ error: "Authentication required" }, 401);
      }

      if (!env.DB) {
        return json({ error: "Database unavailable" }, 503);
      }

      const articleId = Number(publishMatch[1]);

      if (!Number.isSafeInteger(articleId) || articleId <= 0) {
        return json({ error: "Invalid article ID" }, 400);
      }

      try {
        const result = await env.DB.prepare(`
          UPDATE articles
          SET
            status = 'published',
            published_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ? AND status = 'draft'
        `).bind(articleId).run();

        if (!result.meta || result.meta.changes !== 1) {
          return json({
            error: "Draft not found or already published"
          }, 404);
        }

        return json({
          success: true,
          message: "Article published successfully"
        });

      } catch {
        return json({
          error: "Unable to publish article"
        }, 500);
      }
    }

    // SERVE WEBSITE FILES
    return env.ASSETS.fetch(request);
  }
};
