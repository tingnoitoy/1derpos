import { Elysia, t } from "elysia";
import { systemService } from "./service";
import { authMiddleware, requireAdmin } from "../../middleware/auth";
import path from "path";

export const system = new Elysia({ prefix: "/system" })
    .use(authMiddleware)
    .use(requireAdmin)
    .get("/backup", async ({ set }) => {
        try {
            const result = await systemService.backupDatabase();
            return result;
        } catch (error: any) {
            set.status = 500;
            return { success: false, error: error.message };
        }
    }, {
        detail: {
            tags: ["Admin"],
            summary: "Trigger a database backup manually"
        }
    })
    .get("/backups", async () => {
        return await systemService.listBackups();
    }, {
        detail: {
            tags: ["Admin"],
            summary: "List all available backups"
        }
    })
    .get("/download/:filename", async ({ params, set }) => {
        const filePath = path.join(process.cwd(), "backups", params.filename);
        const file = Bun.file(filePath);

        if (await file.exists()) {
            set.headers['Content-Disposition'] = `attachment; filename="${params.filename}"`;
            return file;
        } else {
            set.status = 404;
            return { success: false, error: "File not found" };
        }
    }, {
        params: t.Object({
            filename: t.String()
        }),
        detail: {
            tags: ["Admin"],
            summary: "Download a specific backup file"
        }
    });
