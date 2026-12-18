import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const layoutSource = readFileSync(
  resolve(process.cwd(), "client/src/components/AdminLayout.tsx"),
  "utf8"
);

describe("AdminLayout desktop", () => {
  it("mantém o painel na altura da janela e separa as rolagens do menu e do conteúdo", () => {
    expect(layoutSource).toContain("lg:h-dvh lg:overflow-hidden");
    expect(layoutSource).toContain("min-h-0 flex-1 overflow-y-auto overscroll-contain");
    expect(layoutSource).toContain("shrink-0 p-4 border-t bg-white");
    expect(layoutSource).toContain("lg:h-dvh lg:overflow-y-auto lg:pl-64");
  });
});
