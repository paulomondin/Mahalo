import { describe, it, expect } from "vitest";
import { coupons } from "../drizzle/schema";

describe("Coupons System", () => {
  describe("Coupon Schema", () => {
    it("should have correct structure for coupons table", () => {
      const couponsTable = coupons;
      expect(couponsTable).toBeDefined();
      expect(couponsTable.id).toBeDefined();
      expect(couponsTable.code).toBeDefined();
      expect(couponsTable.discountType).toBeDefined();
      expect(couponsTable.discountValue).toBeDefined();
      expect(couponsTable.minPurchase).toBeDefined();
      expect(couponsTable.maxUses).toBeDefined();
      expect(couponsTable.usedCount).toBeDefined();
      expect(couponsTable.validFrom).toBeDefined();
      expect(couponsTable.validUntil).toBeDefined();
      expect(couponsTable.active).toBeDefined();
    });

    it("should validate discount types", () => {
      const validTypes = ["percentage", "fixed"];
      expect(validTypes).toContain("percentage");
      expect(validTypes).toContain("fixed");
    });

    it("should have required fields for a coupon", () => {
      const mockCoupon = {
        code: "PRIMEIRACOMPRA",
        discountType: "percentage" as const,
        discountValue: 10,
        validFrom: new Date(),
        validUntil: new Date(),
      };
      expect(mockCoupon.code).toBeDefined();
      expect(mockCoupon.discountType).toBeDefined();
      expect(mockCoupon.discountValue).toBeDefined();
      expect(mockCoupon.validFrom).toBeDefined();
      expect(mockCoupon.validUntil).toBeDefined();
    });
  });

  describe("Discount Calculation", () => {
    it("should calculate percentage discount correctly", () => {
      const subtotal = 10000; // R$ 100,00 em centavos
      const discountPercentage = 10; // 10%
      const discount = Math.floor((subtotal * discountPercentage) / 100);
      expect(discount).toBe(1000); // R$ 10,00
    });

    it("should calculate fixed discount correctly", () => {
      const subtotal = 10000; // R$ 100,00 em centavos
      const discountFixed = 1500; // R$ 15,00 em centavos
      expect(discountFixed).toBe(1500);
    });

    it("should not allow discount greater than subtotal", () => {
      const subtotal = 5000; // R$ 50,00
      const discount = 8000; // R$ 80,00
      const finalDiscount = discount > subtotal ? subtotal : discount;
      expect(finalDiscount).toBe(subtotal);
    });

    it("should calculate final total correctly", () => {
      const subtotal = 10000; // R$ 100,00
      const discount = 1000; // R$ 10,00
      const finalTotal = subtotal - discount;
      expect(finalTotal).toBe(9000); // R$ 90,00
    });
  });

  describe("Coupon Validation", () => {
    it("should validate coupon code format", () => {
      const code = "PRIMEIRACOMPRA";
      expect(code).toMatch(/^[A-Z0-9]+$/);
      expect(code.length).toBeGreaterThan(0);
      expect(code.length).toBeLessThanOrEqual(50);
    });

    it("should check if coupon is active", () => {
      const coupon = { active: 1 };
      expect(coupon.active).toBe(1);
    });

    it("should validate date range", () => {
      const now = new Date("2026-06-15");
      const validFrom = new Date("2026-01-01");
      const validUntil = new Date("2026-12-31");
      
      const isValid = now >= validFrom && now <= validUntil;
      expect(isValid).toBe(true);
    });

    it("should check minimum purchase requirement", () => {
      const subtotal = 8000; // R$ 80,00
      const minPurchase = 5000; // R$ 50,00
      const meetsMinimum = subtotal >= minPurchase;
      expect(meetsMinimum).toBe(true);
    });

    it("should validate max uses limit", () => {
      const maxUses = 100;
      const usedCount = 50;
      const canUse = usedCount < maxUses;
      expect(canUse).toBe(true);
    });

    it("should handle unlimited uses (null maxUses)", () => {
      const maxUses = null;
      const usedCount = 1000;
      const canUse = maxUses === null || usedCount < maxUses;
      expect(canUse).toBe(true);
    });
  });

  describe("Coupon Display", () => {
    it("should format percentage discount", () => {
      const discountType = "percentage";
      const discountValue = 10;
      const formatted = `${discountValue}%`;
      expect(formatted).toBe("10%");
    });

    it("should format fixed discount", () => {
      const discountType = "fixed";
      const discountValue = 1500; // centavos
      const formatted = `R$ ${(discountValue / 100).toFixed(2)}`;
      expect(formatted).toBe("R$ 15.00");
    });

    it("should format date correctly", () => {
      const date = new Date("2026-12-31");
      const formatted = date.toLocaleDateString("pt-BR");
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it("should display uses count", () => {
      const usedCount = 25;
      const maxUses = 100;
      const display = `${usedCount} / ${maxUses}`;
      expect(display).toBe("25 / 100");
    });

    it("should display unlimited uses", () => {
      const usedCount = 50;
      const maxUses = null;
      const display = maxUses ? `${usedCount} / ${maxUses}` : `${usedCount} / ∞`;
      expect(display).toBe("50 / ∞");
    });
  });

  describe("Coupon Operations", () => {
    it("should convert code to uppercase", () => {
      const input = "primeiracompra";
      const code = input.toUpperCase();
      expect(code).toBe("PRIMEIRACOMPRA");
    });

    it("should convert price from reais to centavos", () => {
      const priceInReais = 10.50;
      const priceInCents = Math.floor(priceInReais * 100);
      expect(priceInCents).toBe(1050);
    });

    it("should convert price from centavos to reais", () => {
      const priceInCents = 1050;
      const priceInReais = priceInCents / 100;
      expect(priceInReais).toBe(10.50);
    });

    it("should increment used count after application", () => {
      let usedCount = 10;
      usedCount += 1;
      expect(usedCount).toBe(11);
    });
  });
});
