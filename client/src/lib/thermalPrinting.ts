export type ThermalPaperWidth = "58" | "80";

export function getThermalPaperConfig(width: ThermalPaperWidth) {
  const paperWidthMm = width === "58" ? 58 : 80;
  const contentWidthMm = width === "58" ? 52 : 74;

  return {
    paperWidthMm,
    contentWidthMm,
    fontSize: width === "58" ? "10px" : "11px",
    pageRule: `@page { size: ${paperWidthMm}mm auto; margin: 0; }`,
  };
}
