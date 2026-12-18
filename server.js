const { startServer } = require("next/dist/server/lib/start-server");

const parsedPort = Number.parseInt(process.env.PORT ?? "", 10);
const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;

// Bind every IPv4 interface. Container hosts set HOSTNAME to the pod name,
// and listening on that name is not reachable by the gateway.
startServer({
  dir: __dirname,
  isDev: false,
  hostname: "0.0.0.0",
  port,
  allowRetry: false,
}).catch((error) => {
  const message = error instanceof Error ? error.message : "server failed to start";
  console.error(/postgres:\/\//i.test(message) ? "server failed to start" : message);
  process.exit(1);
});
