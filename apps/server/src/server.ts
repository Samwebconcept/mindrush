import { createServer } from "node:http";
import { Server } from "socket.io";
import { z } from "zod";

const config = z
  .object({
    MULTIPLAYER_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  })
  .parse(process.env);

const httpServer = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }

  response.writeHead(404);
  response.end();
});

const io = new Server(httpServer, {
  cors: {
    origin: config.WEB_ORIGIN,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  socket.disconnect(true);
});

httpServer.listen(config.MULTIPLAYER_PORT, () => {
  console.info(
    `MINDRUSH multiplayer service listening on ${config.MULTIPLAYER_PORT}`,
  );
});

function shutdown() {
  io.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
