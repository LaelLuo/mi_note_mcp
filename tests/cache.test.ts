import { describe, expect, test } from "bun:test";

import { NotesCache } from "../src/cache";
import { ContentConverter } from "../src/converter";
import type {
  FolderEntry,
  FullPageResponse,
  NoteEntry,
  SyncFullResponse,
} from "../src/types";

class MockClient {
  constructor(private fullPage: FullPageResponse, private syncResponse: SyncFullResponse) {}

  async fetchFullPage(): Promise<FullPageResponse> {
    return this.fullPage;
  }

  async syncFull(): Promise<SyncFullResponse> {
    return this.syncResponse;
  }

  setFullPage(response: FullPageResponse): void {
    this.fullPage = response;
  }

  setNextSync(response: SyncFullResponse): void {
    this.syncResponse = response;
  }
}

const baseNote: NoteEntry = {
  id: "1",
  tag: "t1",
  status: "normal",
  createDate: 1,
  modifyDate: 1,
  colorId: 0,
  type: "note",
  folderId: "0",
  subject: "",
  snippet: '<text indent="1">hello</text>',
  content: '<text indent="1">hello</text>',
  setting: {
    themeId: 0,
    stickyTime: 0,
    version: 0,
  },
  alertDate: 0,
  alertTag: 0,
  extraInfo: '{"title":"测试"}',
};

const baseFolder: FolderEntry = {
  id: "f1",
  tag: "ft1",
  status: "normal",
  createDate: 1,
  modifyDate: 1,
  deleteTime: 0,
  colorId: 0,
  type: "folder",
  folderId: "0",
  subject: "默认",
  snippet: "",
  setting: {
    themeId: 0,
    stickyTime: 0,
    version: 0,
  },
  alertDate: 0,
  alertTag: 0,
};

function createFullPage(
  entries: NoteEntry[],
  folders: FolderEntry[],
  syncTag: string,
): FullPageResponse {
  return {
    code: 0,
    result: "ok",
    data: {
      entries,
      folders,
      lastPage: true,
      syncTag,
    },
  };
}

function createSyncResponse(entry: NoteEntry, syncTag: string): SyncFullResponse {
  return {
    code: 0,
    result: "ok",
    data: {
      note_view: {
        code: 0,
        result: "ok",
        data: {
          entries: [entry],
          folders: [],
          syncTag,
        },
      },
    },
  };
}

describe("NotesCache", () => {
  test("init 加载笔记并支持检索", async () => {
    const converter = new ContentConverter();
    const client = new MockClient(
      createFullPage([baseNote], [baseFolder], "t1"),
      createSyncResponse(baseNote, "t1"),
    );
    const cache = new NotesCache(client as any, converter, { autoStart: false });

    await cache.init();

    expect(cache.getNotes()).toHaveLength(1);
    expect(cache.searchNotes("测试")).toHaveLength(1);
    expect(cache.getFolders()).toHaveLength(1);
  });

  test("syncOnce 更新缓存内容", async () => {
    const converter = new ContentConverter();
    const updatedNote: NoteEntry = {
      ...baseNote,
      tag: "t2",
      modifyDate: 2,
      snippet: '<text indent="1">world</text>',
      content: '<text indent="1">world</text>',
    };

    const client = new MockClient(
      createFullPage([baseNote], [baseFolder], "t1"),
      createSyncResponse(updatedNote, "t2"),
    );
    const cache = new NotesCache(client as any, converter, { autoStart: false });
    await cache.init();

    await cache.syncOnce();

    const note = cache.getNote("1");
    expect(note?.tag).toBe("t2");
    expect(note?.modifyDate).toBe(2);
  });

  test("syncOnce 处理删除", async () => {
    const converter = new ContentConverter();
    const deletedNote: NoteEntry = {
      ...baseNote,
      status: "deleted",
    };

    const client = new MockClient(
      createFullPage([baseNote], [baseFolder], "t1"),
      createSyncResponse(deletedNote, "t2"),
    );
    const cache = new NotesCache(client as any, converter, { autoStart: false });
    await cache.init();

    await cache.syncOnce();
    expect(cache.getNotes()).toHaveLength(0);
  });

  test("refresh 同步最新文件夹", async () => {
    const converter = new ContentConverter();
    const client = new MockClient(
      createFullPage([baseNote], [baseFolder], "t1"),
      createSyncResponse(baseNote, "t1"),
    );
    const cache = new NotesCache(client as any, converter, { autoStart: false });
    await cache.init();

    const newFolder: FolderEntry = {
      ...baseFolder,
      id: "f2",
      tag: "ft2",
      subject: "新文件夹",
      modifyDate: 3,
    };

    client.setFullPage(createFullPage([baseNote], [baseFolder, newFolder], "t3"));
    await cache.refresh();

    expect(cache.getFolders()).toHaveLength(2);
    expect(cache.getFolders().some((f) => f.id === "f2")).toBe(true);
  });
});
