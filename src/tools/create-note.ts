import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { ContentConverter } from "../converter";
import type { XiaomiNoteClient } from "../client";
import { NotesCache } from "../cache";
import type { WriteNoteEntry } from "../types";
import {
  buildExtraInfoString,
  extractSnippetFromMarkdown,
  extractSnippetFromXml,
  isMdNote,
} from "../note";

interface CreateNoteArgs {
  id?: string;
  title?: string;
  content: string;
  folderId?: string;
  colorId?: number;
}

export function registerCreateNoteTool(
  server: McpServer,
  client: XiaomiNoteClient,
  converter: ContentConverter,
  cache: NotesCache,
): void {
  server.registerTool(
    "create_note",
    {
      description: "创建一条新的新版（mdNote）笔记；若传入已有笔记 id，则直接原地覆盖更新该笔记，不新建重复条目",
      inputSchema: {
        id: z.string().optional().describe("可选：传入已有笔记 ID 时执行原地更新，不创建新笔记"),
        title: z.string().optional().describe("笔记标题，可选"),
        content: z.string().min(1, "笔记内容不能为空").describe("笔记 Markdown 内容"),
        folderId: z.string().optional().describe("目标文件夹 ID，默认 0"),
        colorId: z.number().int().optional().describe("笔记颜色 ID"),
      },
    },
    async ({ id: existingId, title, content, folderId = "0", colorId = 0 }: CreateNoteArgs) => {
      const now = Date.now();
      const markdownContent = content.replace(/\r\n/g, "\n");

      if (existingId && existingId.trim().length > 0) {
        const targetId = existingId.trim();
        const current = await client.getNote(targetId);
        const note = current.data.entry;
        const useMdNote = isMdNote(note) || note.type !== "note";
        const formattedContent = useMdNote
          ? markdownContent
          : converter.markdownToXml(markdownContent);

        const updateEntry: WriteNoteEntry = {
          id: note.id,
          tag: note.tag,
          status: note.status,
          type: useMdNote ? "mdNote" : note.type,
          createDate: note.createDate,
          modifyDate: now,
          colorId: colorId ?? note.colorId,
          content: formattedContent,
          setting: note.setting,
          folderId: folderId && folderId !== "0" ? folderId : String(note.folderId ?? "0"),
          alertDate: note.alertDate,
          extraInfo: buildExtraInfoString(title, note.extraInfo, { isV2MdNote: useMdNote }),
          subject: note.subject,
          snippet: useMdNote
            ? extractSnippetFromMarkdown(formattedContent)
            : extractSnippetFromXml(formattedContent),
        };

        await client.updateNote(targetId, updateEntry);
        const latest = await client.getNote(targetId);
        cache.upsertNote(latest.data.entry);
        await server.server.sendResourceUpdated({ uri: `minote://notes/${targetId}` });

        return {
          content: [
            {
              type: "text" as const,
              text: `已原地更新：${targetId}`,
            },
          ],
        };
      }

      const entry: WriteNoteEntry = {
        type: "mdNote",
        colorId,
        folderId,
        createDate: now,
        modifyDate: now,
        content: markdownContent,
        alertDate: 0,
        setting: {
          themeId: 0,
          stickyTime: 0,
          version: 0,
        },
        extraInfo: buildExtraInfoString(title ?? "", undefined, { isV2MdNote: true }),
        snippet: extractSnippetFromMarkdown(markdownContent),
      };

      const created = await client.createNote(entry);
      const id = String(created.data.entry.id);

      const detail = await client.getNote(id);
      const note = detail.data.entry;
      cache.upsertNote(note);

      server.sendResourceListChanged();
      await server.server.sendResourceUpdated({ uri: `minote://notes/${id}` });

      return {
        content: [
          {
            type: "text" as const,
            text: `创建成功：${id}`,
          },
          {
            type: "resource_link" as const,
            uri: `minote://notes/${id}`,
            name: note.id,
            description: title ?? "",
            mimeType: "text/markdown",
          },
        ],
      };
    },
  );
}
