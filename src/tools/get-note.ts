import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { ContentConverter } from "../converter";
import { XiaomiNoteClient } from "../client";
import { deriveNoteTitle, noteContentToMarkdown } from "../note";
import { NotesCache } from "../cache";

export function registerGetNoteTool(
  server: McpServer,
  client: XiaomiNoteClient,
  converter: ContentConverter,
  cache: NotesCache,
): void {
  server.registerTool(
    "get_note",
    {
      description: "根据笔记 ID 获取 Markdown 内容",
      inputSchema: {
        id: z.string().min(1, "笔记 ID 不能为空").describe("笔记 ID"),
      },
    },
    async ({ id }: { id: string }) => {
      const response = await client.getNote(id);
      const note = response.data.entry;
      cache.upsertNote(note);
      const title = deriveNoteTitle(note, converter);
      const markdown = noteContentToMarkdown(note, converter);

      const header = title ? `# ${title}\n\n` : "";
      return {
        content: [
          {
            type: "text" as const,
            text: `${header}${markdown}`.trim(),
          },
        ],
      };
    }
  );
}
