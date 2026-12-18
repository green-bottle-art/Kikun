import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { isAbsolute, resolve } from "node:path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl?.startsWith("file:")) {
    throw new Error("DATABASE_URL must point to a local SQLite file.");
  }

  const [databasePath, query] = databaseUrl.slice("file:".length).split("?", 2);
  const resolvedPath = isAbsolute(databasePath)
    ? databasePath
    : resolve(process.cwd(), "prisma", databasePath);

  const adapter = new PrismaLibSQL({
    url: `file:${resolvedPath}${query ? `?${query}` : ""}`,
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
``