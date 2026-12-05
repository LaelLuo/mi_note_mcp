export interface NoteSettingDataItem {
  digest: string;
  mimeType: string;
  fileId: string;
}

export interface NoteSetting {
  themeId: number;
  stickyTime: number;
  version: number;
  data?: NoteSettingDataItem[];
}

export type NoteStatus = "normal" | "deleted";

export interface NoteEntry {
  id: string;
  tag: string;
  status: NoteStatus;
  createDate: number;
  modifyDate: number;
  colorId: number;
  type: "mdNote" | "note" | "mindMap" | string;
  folderId: string;
  subject: string;
  snippet: string;
  content?: string;
  setting: NoteSetting;
  alertDate: number;
  alertTag: number;
  extraInfo?: string;
}

export interface WriteNoteEntry {
  id?: string;
  tag?: string;
  status?: NoteStatus;
  type?: "mdNote" | "note" | string;
  createDate: number;
  modifyDate: number;
  colorId: number;
  content: string;
  setting?: NoteSetting;
  folderId: string;
  alertDate?: number;
  extraInfo?: string;
  subject?: string;
  snippet?: string;
}

export interface FolderEntry {
  id: string;
  tag: string;
  status: NoteStatus;
  createDate: number;
  modifyDate: number;
  deleteTime: number;
  colorId: number;
  type: "folder";
  folderId: string;
  subject: string;
  snippet: string;
  setting: {
    themeId: number;
    stickyTime: number;
    version: number;
  };
  alertDate: number;
  alertTag: number;
}

export interface WriteFolderEntry {
  id?: string;
  tag?: string;
  status?: NoteStatus;
  createDate: number;
  modifyDate: number;
  deleteTime?: number;
  colorId?: number;
  type?: "folder";
  folderId?: string;
  subject: string;
  snippet?: string;
  setting?: {
    themeId?: number;
    stickyTime?: number;
    version?: number;
  };
  alertDate?: number;
  alertTag?: number;
}

export interface FullPageData {
  entries: NoteEntry[];
  folders: FolderEntry[];
  lastPage: boolean;
  syncTag: string;
}

export interface ApiEnvelope<T> {
  code: number;
  result: string;
  retriable?: boolean;
  description?: string;
  ts?: number;
  data: T;
}

export type FullPageResponse = ApiEnvelope<FullPageData>;

export interface NoteDetailPayload {
  entry: NoteEntry;
}

export type NoteDetailResponse = ApiEnvelope<NoteDetailPayload>;

export interface FolderDetailPayload {
  entry: FolderEntry;
}

export type FolderDetailResponse = ApiEnvelope<FolderDetailPayload>;

export interface CreateFolderResponseData {
  entry: FolderEntry;
}

export type CreateFolderResponse = ApiEnvelope<CreateFolderResponseData>;

export interface CreateNoteResponseData {
  entry: {
    id: string;
    tag: string;
    type: string;
    folderId: string | number;
    content: string;
    createDate: number;
    modifyDate: number;
    colorId?: number;
    alertDate?: number;
  };
}

export type CreateNoteResponse = ApiEnvelope<CreateNoteResponseData>;

export interface DeleteNoteResponseData {
  id: string;
  tag: string;
  conflict?: boolean;
}

export type DeleteNoteResponse = ApiEnvelope<DeleteNoteResponseData>;
export type DeleteFolderResponse = DeleteNoteResponse;

export interface SyncNoteViewData {
  entries: NoteEntry[];
  folders: FolderEntry[];
  syncTag: string;
  haveExtra?: boolean;
}

export interface SyncNoteViewEnvelope {
  code: number;
  result: string;
  data: SyncNoteViewData;
}

export interface SyncFullPayload {
  note_view: SyncNoteViewEnvelope;
}

export type SyncFullResponse = ApiEnvelope<SyncFullPayload>;

export interface UploadTokenResponse {
  storage: {
    uploadId: string;
    exists: boolean;
    kss: {
      stat: string;
      block_metas: Array<{
        block_meta: string;
        is_existed?: number;
      }>;
      node_urls: string[];
      file_meta: string;
      contentCacheKey?: string;
    };
  };
}

export type RequestUploadResponse = ApiEnvelope<UploadTokenResponse>;

export interface CommitMeta {
  commit_meta: string;
}

export interface CommitUploadPayload {
  storage: {
    uploadId: string;
    size: number;
    sha1: string;
    kss: {
      file_meta: string;
      commit_metas: CommitMeta[];
    };
  };
}

export interface CommitUploadResponseData {
  digest: string;
  fileId: string;
}

export type CommitUploadResponse = ApiEnvelope<CommitUploadResponseData>;

export interface NotesListItem {
  id: string;
  title: string;
  snippet: string;
  modifyDate: number;
  folderId: string;
}

export interface MiNoteConfig {
  serviceToken: string;
  userId: string;
  uLocale?: string;
  syncInterval?: number;
  baseUrl?: string;
  slh?: string;
  ph?: string;
  passToken?: string;
  deviceId?: string;
  cUserId?: string;
}
