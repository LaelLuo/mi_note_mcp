import { describe, expect, test } from "bun:test";

import { ContentConverter } from "../src/converter";

describe("ContentConverter", () => {
  const converter = new ContentConverter();

  test("xmlToMarkdown 转换普通文本与任务列表", () => {
    const xml = [
      '<text indent="1">第一行</text>',
      '<input type="checkbox" checked="true" />完成任务',
      '<input type="checkbox" />待处理',
      '<bullet indent="1" />列表项',
    ].join("\n");

    const markdown = converter.xmlToMarkdown(xml);
    expect(markdown).toBe("第一行\n- [x] 完成任务\n- [ ] 待处理\n- 列表项");
  });

  test("markdownToXml 转换图片与粗体", () => {
    const markdown = "**标题**\n- [x] 勾选\n![图](minote://image/abc)";
    const xml = converter.markdownToXml(markdown);

    expect(xml).toContain('<text indent="1"><b>标题</b></text>');
    expect(xml).toContain('<input type="checkbox" checked="true" />勾选');
    expect(xml).toContain('<img fileid="abc" imgshow="0" imgdes="" />');
  });

  test("markdownToXml 支持上传映射 URL", () => {
    const markdown = "![图](https://example.com/image.png)";
    const map = new Map([["https://example.com/image.png", "file-123"]]);
    const xml = converter.markdownToXml(markdown, map);

    expect(xml).toBe('<img fileid="file-123" imgshow="0" imgdes="" />');
  });
});
