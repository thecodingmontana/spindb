import { env } from "@/env";

interface ConnectionConfig {
  type: string;
  user: string;
  password: string;
  port: number;
  databaseName?: string;
}

/**
 * Detect if request is from local network or remote
 */
export function isLocalRequest(requestHost: string): boolean {
  const localHosts = ["localhost", "127.0.0.1", "::1", "0.0.0.0"];

  // Check if IP is in local network range
  const isPrivateIP = (ip: string) => {
    return (
      /^(10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|192\.168\.)/.test(ip) ||
      localHosts.includes(ip)
    );
  };

  return (
    isPrivateIP(requestHost) || localHosts.some((h) => requestHost.includes(h))
  );
}

/**
 * Get appropriate host based on environment and request
 */
export function getConnectionHost(isLocal: boolean): string {
  if (isLocal) {
    return "localhost";
  }

  // For remote connections, use public IP or domain
  return env.SERVER_DOMAIN || "localhost";
}

/**
 * Build connection string based on database type and host
 */
function buildConnectionString(config: ConnectionConfig, host: string): string {
  const { type, user, password, port, databaseName } = config;

  switch (type) {
    case "mysql":
      return `mysql://${user}:${password}@${host}:${port}/${databaseName || ""}`;

    case "postgres":
      return `postgresql://${user}:${password}@${host}:${port}/${databaseName || "postgres"}`;

    case "mongo":
      return `mongodb://${user}:${password}@${host}:${port}/${databaseName || "admin"}?authSource=admin`;

    case "redis": {
      const authPart = password ? `${password}@` : "";
      return `redis://${authPart}${host}:${port}`;
    }

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}

/**
 * Generate connection string based on request context
 */
export function generateConnectionString(
  config: ConnectionConfig,
  requestHost?: string,
): string {
  const isLocal = requestHost ? isLocalRequest(requestHost) : true;
  const host = getConnectionHost(isLocal);
  return buildConnectionString(config, host);
}

/**
 * Generate both local and remote connection strings
 */
export function generateAllConnectionStrings(config: ConnectionConfig) {
  return {
    local: buildConnectionString(config, "localhost"),
    remote: buildConnectionString(config, env.SERVER_DOMAIN || "localhost"),
  };
}

/**
 * Generate CLI connection command
 */
export function generateCLICommand(
  config: ConnectionConfig,
  isLocal: boolean = true,
): string {
  const host = getConnectionHost(isLocal);
  const { type, user, password, port, databaseName } = config;

  switch (type) {
    case "mysql":
      return `mysql -h ${host} -P ${port} -u ${user} -p${password} ${databaseName || ""}`;

    case "postgres":
      return `PGPASSWORD=${password} psql -h ${host} -p ${port} -U ${user} -d ${databaseName || "postgres"}`;

    case "mongo":
      return `mongosh "mongodb://${user}:${password}@${host}:${port}/${databaseName || "admin"}?authSource=admin"`;

    case "redis": {
      const authCmd = password ? ` -a ${password}` : "";
      return `redis-cli -h ${host} -p ${port}${authCmd}`;
    }

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}

/**
 * Generate SSH tunnel command for secure remote access
 */
export function generateSSHTunnelCommand(config: ConnectionConfig): string {
  const publicHost = env.SERVER_DOMAIN || "localhost";
  const sshUser = env.SSH_USER || "root";
  const sshPort = env.SSH_PORT || 22;

  return `ssh -L ${config.port}:localhost:${config.port} ${sshUser}@${publicHost} -p ${sshPort}`;
}

/**
 * Generate connection details for GUI tools
 */
export function generateConnectionDetails(
  config: ConnectionConfig,
  requestHost?: string,
) {
  const isLocal = requestHost ? isLocalRequest(requestHost) : true;
  const host = getConnectionHost(isLocal);
  const allStrings = generateAllConnectionStrings(config);

  return {
    // Current connection (based on request)
    current: {
      host,
      port: config.port,
      username: config.user,
      password: config.password,
      database: config.databaseName || undefined,
      connectionString: buildConnectionString(config, host),
      cliCommand: generateCLICommand(config, isLocal),
    },
    // Local connection (always localhost)
    local: {
      host: "localhost",
      port: config.port,
      username: config.user,
      password: config.password,
      database: config.databaseName || undefined,
      connectionString: allStrings.local,
      cliCommand: generateCLICommand(config, true),
    },
    // Remote connection (public host)
    remote: {
      host: env.SERVER_DOMAIN || "localhost",
      port: config.port,
      username: config.user,
      password: config.password,
      database: config.databaseName || undefined,
      connectionString: allStrings.remote,
      cliCommand: generateCLICommand(config, false),
      sshTunnel: generateSSHTunnelCommand(config),
    },
  };
}
