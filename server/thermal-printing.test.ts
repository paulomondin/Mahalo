import { describe, expect, it } from "vitest";
import { getThermalPaperConfig } from "../client/src/lib/thermalPrinting";

describe("configuração de impressão térmica", () => {
  it("configura bobina de 58 mm com área útil compacta e altura automática", () => {
    expect(getThermalPaperConfig("58")).toEqual({
      paperWidthMm: 58,
      contentWidthMm: 52,
      fontSize: "10px",
      pageRule: "@page { size: 58mm auto; margin: 0; }",
    });
  });

  it("configura bobina de 80 mm sem margens de página", () => {
    const config = getThermalPaperConfig("80");

    expect(config.paperWidthMm).toBe(80);
    expect(config.contentWidthMm).toBe(74);
    expect(config.pageRule).toContain("80mm auto");
    expect(config.pageRule).toContain("margin: 0");
  });
});
