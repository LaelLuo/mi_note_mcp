import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { XiaomiNoteClient } from "../client";
import { NotesCache } from "../cache";

interface DeleteNoteArgs {
  id: string;
  purge?: boolean;
}

export function registerDeleteNoteTool(
  server: McpServer,
  client: XiaomiNoteClient,
  cache: NotesCache,
): void {
  server.registerTool(
    "delete_note",
    {
      description: "删除指定 ID 的笔记（自动处理先软删再永久删除，避免 51006 错误）",
      inputSchema: {
        id: z.string().min(1, "笔记 ID 不能为空"),
        purge: z.boolean().optional().describe("是否永久删除"),
      },
    },
    async ({ id, purge = false }: DeleteNoteArgs) => {
      const fresh = await client.getNote(id);
      const tag = fresh.data.entry.tag;

      const softRes = await client.deleteNote(id, tag, false);
      if (softRes.code !== 0) {
        throw new Error(`删除笔记 ${id} 失败：${softRes.description ?? softRes.result} (code=${softRes.code})`);
      }

      if (purge) {
        const nextTag = softRes.data?.tag ?? tag;
        const purgeRes = await client.deleteNote(id, nextTag, true);
        if (purgeRes.code !== 0) {
          throw new Error(`永久删除笔记 ${id} 失败：${purgeRes.description ?? purgeRes.result} (code=${purgeRes.code})`);
        }
      }

      cache.removeNote(id);

      server.sendResourceListChanged();
      await server.server.sendResourceUpdated({ uri: `minote://notes/${id}` });

      return {
        content: [
          {
            type: "text" as const,
            text: purge ? `笔记 ${id} 已永久删除。` : `笔记 ${id} 已移至回收站。`,
          },
        ],
      };
    },
  );
}
