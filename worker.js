
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        status: "online",
        message: "MaheshReddy API is running"
      });
    }

    return new Response("MaheshReddy backend is running.", {
      headers: { "Content-Type": "text/plain" }
    });
  }
};
