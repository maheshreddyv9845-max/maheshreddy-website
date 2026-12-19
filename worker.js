
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Backend health check
    if (url.pathname === "/api/health") {
      return Response.json({
        status: "online",
        message: "MaheshReddy API is running"
      });
    }

    // Serve the existing website files
    return env.ASSETS.fetch(request);
  }
};
