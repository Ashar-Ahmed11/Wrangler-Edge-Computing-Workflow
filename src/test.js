export default {
  async fetch(request, env, ctx) {
    // Handle preflight OPTIONS requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "*",
        },
      });
    }

    // Proxy non-GET requests directly to backend
    if (request.method !== "GET") {
      const backendResponse = await fetch(
        "exapleapi" +
          new URL(request.url).pathname,
        { method: request.method, body: request.body }
      );

      return new Response(await backendResponse.text(), {
        status: backendResponse.status,
        headers: {
          ...Object.fromEntries(backendResponse.headers),
          "Access-Control-Allow-Origin": "*", // CORS header
        },
      });
    }

    console.log(
      "THEURL: exapleapi" +
        new URL(request.url).pathname
    );

    const cache = caches.default;
    const cacheKey = new Request(request.url, request);

    // Check cache
    let cachedResponse = await cache.match(cacheKey);

    if (cachedResponse) {
      return new Response(cachedResponse.body, {
        status: cachedResponse.status,
        statusText: cachedResponse.statusText,
        headers: {
          ...Object.fromEntries(cachedResponse.headers),
          "X-Cache": "HIT",
          "Access-Control-Allow-Origin": "*", // CORS header
        },
      });
    }

    const apiUrl =
      "exapleapi/api/products/allproducts";

    try {
      const backendResponse = await fetch(apiUrl, { method: "GET" });

      // Read the body fully
      const body = await backendResponse.text();

      // Build new response for caching
      const responseToCache = new Response(body, {
        status: backendResponse.status,
        statusText: backendResponse.statusText,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=84600, stale-while-revalidate=30",
        },
      });

      // Cache it asynchronously
      ctx.waitUntil(cache.put(cacheKey, responseToCache.clone()));

      // Return to client with CORS
      return new Response(body, {
        status: backendResponse.status,
        statusText: backendResponse.statusText,
        headers: {
          "Content-Type": "application/json",
          "X-Cache": "MISS",
          "Access-Control-Allow-Origin": "*", // CORS header
        },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch products", details: err.message }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*", // CORS header
          },
        }
      );
    }
  },
};
