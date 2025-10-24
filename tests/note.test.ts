import { describe, expect, test } from "bun:test";

import { ContentConverter } from "../src/converter";
import { buildExtraInfoString, deriveNoteTitle, extractSnippetFromXml } from "../src/note";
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
});
