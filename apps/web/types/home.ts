import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconRedis } from "@repo/ui/svgs/icons/redis";

export const features = [
  {
    title: "Multi-database support",
    desc: "Manage PostgreSQL, MySQL, MongoDB, and Redis in one place. Switch between different database types seamlessly with automatic configuration and connection management. Each database runs independently with its own isolated environment.",
    type: "databases",
  },
  {
    title: "Real-time monitoring",
    desc: "Monitor database status, metrics, and resource usage live. Track CPU usage, memory consumption, active connections, and query performance in real-time. Get instant insights into your database health with visual charts and alerts.",
    type: "monitoring",
  },
  {
    title: "Maximum Control",
    desc: "Full control over database configuration, ports, and lifecycle management. Start, stop, and restart databases with a single click. Configure memory limits, connection pools, and performance settings through an intuitive interface.",
    type: "control",
  },
  {
    title: "Port management",
    desc: "Automatic port conflict detection and resolution. SpinDB intelligently assigns available ports to your databases and prevents conflicts. Easily customize port assignments or let the system handle it automatically.",
    type: "ports",
  },
  {
    title: "Version management",
    desc: "Install and manage multiple versions of each database type. Run PostgreSQL 14 and 15 side by side, or test your app against different MySQL versions. Switch between versions instantly without data migration.",
    type: "versions",
  },
  {
    title: "Easy installation",
    desc: "Straightforward installation process with minimal or advanced configuration. Get started in seconds with smart defaults, or customize every aspect of your database setup. No complex setup scripts or dependency management required.",
    type: "installation",
  },
];

export const databases = [
  {
    id: "postgresql",
    name: "PostgreSQL",
    Icon: IconPostgresql,
    connectionString: "postgresql://admin:wks892@postgres.spindb.app:5432/main",
  },
  {
    id: "mysql",
    name: "MySQL",
    Icon: IconMysql,
    connectionString: "mysql://admin:wks892@mysql.spindb.app:3306/main",
  },
  {
    id: "mongodb",
    name: "MongoDB",
    Icon: IconMongodb,
    connectionString: "mongodb+srv://admin:wks892@mongodb.spindb.app/main",
  },
  {
    id: "redis",
    name: "Redis",
    Icon: IconRedis,
    connectionString: "redis://admin:wks892@redis.spindb.app:6379",
  },
];
