import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { env } from "../../config/env";

const execAsync = promisify(exec);

export class SystemService {
    private backupDir = path.resolve(process.cwd(), "backups");

    constructor() {
        if (!fs.existsSync(this.backupDir)) {
            fs.mkdirSync(this.backupDir, { recursive: true });
        }
    }

    async backupDatabase() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const fileName = `backup-${timestamp}.sql`;
        const filePath = path.join(this.backupDir, fileName);

        try {
            // Extract connection details from DATABASE_URL
            // Format: postgresql://user:password@host:port/database
            const dbUrl = env.DATABASE_URL;

            console.log(`Starting database backup to ${fileName}...`);

            // Using pg_dump
            // We pass the URL directly to pg_dump if possible, or set PGPASSWORD
            await execAsync(`pg_dump "${dbUrl}" > "${filePath}"`);

            console.log(`Backup completed: ${filePath}`);

            // Optional: Compress the backup
            await execAsync(`gzip "${filePath}"`);
            const compressedPath = `${filePath}.gz`;

            // Clean up old backups (keep last 7 days)
            await this.cleanupOldBackups();

            return {
                success: true,
                fileName: `${fileName}.gz`,
                path: compressedPath,
                timestamp: new Date().toISOString(),
            };
        } catch (error: any) {
            console.error("Backup failed:", error);
            throw new Error(`Database backup failed: ${error.message}`);
        }
    }

    private async cleanupOldBackups() {
        const files = fs.readdirSync(this.backupDir);
        const now = Date.now();
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

        for (const file of files) {
            const filePath = path.join(this.backupDir, file);
            const stats = fs.statSync(filePath);
            if (now - stats.mtimeMs > sevenDaysMs) {
                console.log(`Deleting old backup: ${file}`);
                fs.unlinkSync(filePath);
            }
        }
    }

    async listBackups() {
        if (!fs.existsSync(this.backupDir)) return [];

        const files = fs.readdirSync(this.backupDir);
        return files
            .map(file => {
                const stats = fs.statSync(path.join(this.backupDir, file));
                return {
                    fileName: file,
                    size: stats.size,
                    createdAt: stats.mtime,
                };
            })
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
}

export const systemService = new SystemService();
