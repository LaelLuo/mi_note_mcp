import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { ContentConverter } from "../converter";
import type { XiaomiNoteClient } from "../client";
import { NotesCache } from "../cache";
import {
  buildExtraInfoString,
  extractSnippetFromMarkdown,
  extractSnippetFromXml,
  isMdNote,
} from "../note";
import type { WriteNoteEntry } from "../types";

interface UpdateNoteArgs {
  id: string;
  content: string;
  title?: string;
  folderId?: string;
  colorId?: number;
}

export function registerUpdateNoteTool(
  server: McpServer,
  client: XiaomiNoteClient,
  converter: ContentConverter,
  cache: NotesCache,
): void {
  server.registerTool(
    "update_note",
    {
      description: "根据 ID 更新笔记内容（自动适配新版 mdNote 与旧版 XML）",
      inputSchema: {
        id: z.string().min(1, "笔记 ID 不能为空"),
        content: z.string().min(1, "笔记内容不能为空"),
        title: z.string().optional(),
        folderId: z.string().optional(),
        colorId: z.number().int().optional(),
      },
    },
    async ({ id, content, title, folderId, colorId }: UpdateNoteArgs) => {
      const current = await client.getNote(id);
      const note = current.data.entry;
      const useMdNote = isMdNote(note) || note.type !== "note";

      const formattedContent = useMdNote
        ? content.replace(/\r\n/g, "\n")
        : converter.markdownToXml(content);
      const now = Date.now();

      const entry: WriteNoteEntry = {
        id: note.id,
        tag: note.tag,
        status: note.status,
        type: useMdNote ? "mdNote" : note.type,
        createDate: note.createDate,
        modifyDate: now,
        colorId: colorId ?? note.colorId,
        content: formattedContent,
        setting: note.setting,
        folderId: folderId ?? String(note.folderId ?? "0"),
        alertDate: note.alertDate,
        extraInfo: buildExtraInfoString(title, note.extraInfo, { isV2MdNote: useMdNote }),
        subject: note.subject,
        snippet: useMdNote
          ? extractSnippetFromMarkdown(formattedContent)
          : extractSnippetFromXml(formattedContent),
      };

      await client.updateNote(id, entry);
      const latest = await client.getNote(id);
      cache.upsertNote(latest.data.entry);

      await server.server.sendResourceUpdated({ uri: `minote://notes/${id}` });

      return {
        content: [
          {
            type: "text" as const,
            text: `笔记 ${id} 更新完成。`,
          },
        ],
      };
    },
  );
}
