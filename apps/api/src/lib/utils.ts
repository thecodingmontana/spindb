import net from "net";

// Utility: Check if port is available
export async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => resolve(false));
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
  });
}

// Utility: Find next available port starting from base
export async function findAvailablePort(basePort: number): Promise<number> {
  let port = basePort;
  while (!(await isPortAvailable(port))) {
    port++;
  }
  return port;
}
