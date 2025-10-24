import { describe, expect, test } from "bun:test";

import { XiaomiNoteClient } from "../src/client";
import type { MiNoteConfig } from "../src/types";

describe("XiaomiNoteClient cookie header", () => {
  test("包含可选的 i.mi.com_slh 与 i.mi.com_ph", () => {
    const client = new XiaomiNoteClient({
      serviceToken: "service-token",
      userId: "user-id",
      slh: "slh-token",
      ph: "ph-token",
    });

    const cookieHeader = (client as any).buildCookieHeader() as string;

    expect(cookieHeader).toContain("serviceToken=service-token");
    expect(cookieHeader).toContain("userId=user-id");
    expect(cookieHeader).toContain("uLocale=zh_CN");
    expect(cookieHeader).toContain("i.mi.com_slh=slh-token");
    expect(cookieHeader).toContain("i.mi.com_ph=ph-token");
  });

  test("自动根据 Set-Cookie 更新 token", async () => {
    const client = new XiaomiNoteClient({
      serviceToken: "old-token",
      userId: "user-id",
    });

    const response: any = {
      headers: new Headers(),
    };

    const cookies = [
      "serviceToken=new-token; Path=/; HttpOnly",
      "i.mi.com_slh=new-slh; Path=/; HttpOnly",
      "i.mi.com_ph=new-ph; Path=/; HttpOnly",
    ];

    (response.headers as any).getSetCookie = () => cookies;
    cookies.forEach((cookie) => response.headers.append("set-cookie", cookie));

    await (client as any).updateCookiesFromResponse(response);

    const header = (client as any).buildCookieHeader() as string;
    expect(header).toContain("serviceToken=new-token");
    expect(header).toContain("i.mi.com_slh=new-slh");
    expect(header).toContain("i.mi.com_ph=new-ph");
  });

  test("更新配置时触发持久化回调", async () => {
    const updates: MiNoteConfig[] = [];
    const client = new XiaomiNoteClient(
      {
        serviceToken: "old-token",
        userId: "user-id",
      },
      {
        onConfigUpdated: (config) => {
          updates.push(config);
        },
      },
    );

    const response: any = {
      headers: new Headers(),
    };

    const cookies = [
      "serviceToken=new-token; Path=/; HttpOnly",
      "userId=new-user; Path=/; HttpOnly",
    ];

    (response.headers as any).getSetCookie = () => cookies;
    cookies.forEach((cookie) => response.headers.append("set-cookie", cookie));

    await (client as any).updateCookiesFromResponse(response);

    expect(updates).toHaveLength(1);
   expect(updates[0]!.serviceToken).toBe("new-token");
   expect(updates[0]!.userId).toBe("new-user");
 });

  test("更新 passToken、deviceId 与 cUserId", async () => {
    const client = new XiaomiNoteClient({
      serviceToken: "token",
      userId: "user-id",
      passToken: "old-pass",
      deviceId: "old-device",
    });

    const response: any = {
      headers: new Headers(),
    };

    const cookies = [
      "passToken=new-pass; Path=/; HttpOnly",
      "deviceId=new-device; Path=/; HttpOnly",
      "cUserId=new-cuser; Path=/; HttpOnly",
    ];

    (response.headers as any).getSetCookie = () => cookies;
    cookies.forEach((cookie) => response.headers.append("set-cookie", cookie));

    await (client as any).updateCookiesFromResponse(response);

    const config = (client as any).currentConfig as MiNoteConfig;
    expect(config.passToken).toBe("new-pass");
    expect(config.deviceId).toBe("new-device");
    expect(config.cUserId).toBe("new-cuser");
  });
});
