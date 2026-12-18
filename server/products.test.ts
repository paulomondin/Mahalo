import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";

describe("Products API", () => {
  it("should list products", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as any,
      res: {} as any,
    });

    const products = await caller.products.list();
    expect(Array.isArray(products)).toBe(true);
  });

  it("should list featured products", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as any,
      res: {} as any,
    });

    const featured = await caller.products.featured();
    expect(Array.isArray(featured)).toBe(true);
    expect(featured.length).toBeLessThanOrEqual(20);
  });
});

describe("Categories API", () => {
  it("should list categories", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as any,
      res: {} as any,
    });

    const categories = await caller.categories.list();
    expect(Array.isArray(categories)).toBe(true);
  });
});
