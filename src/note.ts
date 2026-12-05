import { randomUUID } from "crypto";

import { ContentConverter } from "./converter";
import type { NoteEntry, NotesListItem } from "./types";

export interface NoteExtraInfo {
  title?: string;
  note_content_type?: string;
  relationType?: string;
  isPrivate?: boolean;
  clientUuid?: string;
  recognizedFiles?: string;
  web_images?: string;
  mind_content?: string;
  mind_content_plain_text?: string;
  [key: string]: unknown;
}

export function isMdNote(note: Pick<NoteEntry, "type">): boolean {
  return note.type === "mdNote";
}

export function noteContentToMarkdown(note: NoteEntry, converter: ContentConverter): string {
  const raw = note.content ?? note.snippet ?? "";
  if (isMdNote(note)) {
    return raw.trim();
  }
  return converter.xmlToMarkdown(raw);
}

export function buildNotesListItem(note: NoteEntry, converter: ContentConverter): NotesListItem {
  const title = deriveNoteTitle(note, converter);
  const snippetMarkdown = isMdNote(note)
    ? (note.snippet ?? "").trim()
    : converter.xmlToMarkdown(note.snippet ?? "");
  return {
    id: String(note.id),
    title,
    snippet: snippetMarkdown,
    modifyDate: note.modifyDate,
    folderId: String(note.folderId ?? "0"),
  };
}

export function deriveNoteTitle(note: NoteEntry, converter: ContentConverter): string {
  const extraInfo = parseExtraInfo(note.extraInfo);
  if (extraInfo?.title && extraInfo.title.trim().length > 0) {
    return extraInfo.title.trim();
  }

  if (note.subject && note.subject.trim().length > 0) {
    return note.subject.trim();
  }

  const rawSnippet = isMdNote(note)
    ? (note.snippet ?? "")
    : converter.xmlToMarkdown(note.snippet ?? "");

  const firstLine = rawSnippet
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  return firstLine ?? `笔记 ${note.id}`;
}

export function parseExtraInfo(raw: string | undefined): NoteExtraInfo | undefined {
  if (!raw) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(raw) as NoteExtraInfo;
    return parsed;
  } catch (error) {
    console.warn(`解析 extraInfo 失败: ${(error as Error).message}`);
    return undefined;
  }
}

export function buildExtraInfoString(
  title: string | undefined,
  existing?: string,
  options: { isV2MdNote?: boolean } = {},
): string | undefined {
  const base = parseExtraInfo(existing);
  const isV2 = options.isV2MdNote === true;

  if (!isV2) {
    const info: NoteExtraInfo = {
      note_content_type: base?.note_content_type ?? "common",
      title: base?.title,
      web_images: base?.web_images,
      mind_content: base?.mind_content,
      mind_content_plain_text: base?.mind_content_plain_text,
    };

    if (title !== undefined) {
      info.title = title;
    }

    const entries = Object.entries(info).filter(([, value]) => value !== undefined && value !== "");
    if (entries.length === 0) {
      return undefined;
    }

    return JSON.stringify(Object.fromEntries(entries));
  }

  const info: NoteExtraInfo = {
    ...(base ?? {}),
    note_content_type: base?.note_content_type ?? "main",
    relationType: base?.relationType ?? "main",
    isPrivate: base?.isPrivate ?? false,
    clientUuid: base?.clientUuid ?? randomUUID(),
    recognizedFiles: base?.recognizedFiles ?? "",
  };

  if (title !== undefined) {
    info.title = title;
  } else if (info.title === undefined) {
    info.title = "";
  }

  return JSON.stringify(info);
}

export function extractSnippetFromXml(xml: string): string {
  const snippet = xml
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  return snippet ?? "";
}

export function extractSnippetFromMarkdown(markdown: string): string {
  const cleaned = markdown
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 5)
    .join("\n");

  return cleaned.slice(0, 150);
}
