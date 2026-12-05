import { describe, expect, test } from "bun:test";

import { ContentConverter } from "../src/converter";
import {
  buildExtraInfoString,
  buildNotesListItem,
  deriveNoteTitle,
  extractSnippetFromMarkdown,
  extractSnippetFromXml,
  noteContentToMarkdown,
} from "../src/note";
import type { NoteEntry } from "../src/types";

const baseNote: NoteEntry = {
  id: "1",
  tag: "1",
  status: "normal",
  createDate: Date.now(),
  modifyDate: Date.now(),
  colorId: 0,
  type: "note",
  folderId: "0",
  subject: "",
  snippet: '<text indent="1">备忘内容</text>',
  setting: {
    themeId: 0,
    stickyTime: 0,
    version: 0,
  },
  alertDate: 0,
  alertTag: 0,
};

describe("deriveNoteTitle", () => {
  const converter = new ContentConverter();

  test("优先使用 extraInfo.title", () => {
    const note: NoteEntry = {
      ...baseNote,
      extraInfo: '{"title":"自定义标题"}',
    };
    expect(deriveNoteTitle(note, converter)).toBe("自定义标题");
  });

  test("其次使用 subject", () => {
    const note: NoteEntry = {
      ...baseNote,
      subject: "主题标题",
    };
    expect(deriveNoteTitle(note, converter)).toBe("主题标题");
  });

  test("最后从 snippet 派生", () => {
    expect(deriveNoteTitle(baseNote, converter)).toBe("备忘内容");
  });
  test("buildExtraInfoString 保留原始内容并更新标题", () => {
    const original = '{"title":"旧标题","note_content_type":"common"}';
    const updated = buildExtraInfoString("新标题", original);
    expect(updated).toBe('{"note_content_type":"common","title":"新标题"}');
  });

  test("extractSnippetFromXml 取首行", () => {
    const snippet = extractSnippetFromXml('<text indent="1">第一行</text>\n<text indent="1">第二行</text>');
    expect(snippet).toBe('<text indent="1">第一行</text>');
  });

  test("buildExtraInfoString 支持新版 v2 mdNote 字段并保留原有元数据", () => {
    const original = '{"title":"旧标题","v3SyncId":12345,"clientUuid":"abc-123"}';
    const updated = buildExtraInfoString("新版标题", original, { isV2MdNote: true });
    const parsed = JSON.parse(updated!);
    expect(parsed.title).toBe("新版标题");
    expect(parsed.note_content_type).toBe("main");
    expect(parsed.relationType).toBe("main");
    expect(parsed.isPrivate).toBe(false);
    expect(parsed.clientUuid).toBe("abc-123");
    expect(parsed.v3SyncId).toBe(12345);
  });

  test("noteContentToMarkdown 直接返回新版 mdNote 原生 Markdown", () => {
    const mdNote: NoteEntry = {
      ...baseNote,
      type: "mdNote",
      content: "## 标题\n\n- [ ] 待办事项\n- [x] 已完成",
      snippet: "## 标题",
    };
    expect(noteContentToMarkdown(mdNote, converter)).toBe("## 标题\n\n- [ ] 待办事项\n- [x] 已完成");
  });

  test("buildNotesListItem 规范化新版数值型 folderId 并保留 Markdown 摘要", () => {
    const mdNote = {
      ...baseNote,
      type: "mdNote",
      folderId: 0 as unknown as string,
      extraInfo: '{"title":"新版笔记"}',
      snippet: "- [ ] 任务一",
    };
    const item = buildNotesListItem(mdNote, converter);
    expect(item.folderId).toBe("0");
    expect(item.title).toBe("新版笔记");
    expect(item.snippet).toBe("- [ ] 任务一");
  });

  test("extractSnippetFromMarkdown 截取前几行非空内容", () => {
    const snippet = extractSnippetFromMarkdown("\n## 标题\n\n- [ ] 第一项\n- [ ] 第二项\n");
    expect(snippet).toBe("## 标题\n- [ ] 第一项\n- [ ] 第二项");
  });
});
