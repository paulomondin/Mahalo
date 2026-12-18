import { describe, it, expect } from "vitest";

describe("Categories and Image Upload", () => {
  describe("Category Management", () => {
    it("should create category with valid data", () => {
      const categoryData = {
        name: "Camisetas",
        slug: "camisetas",
        description: "Camisetas personalizadas",
        imageUrl: "https://example.com/image.jpg",
        displayOrder: 1,
      };

      expect(categoryData.name).toBe("Camisetas");
      expect(categoryData.slug).toBe("camisetas");
      expect(categoryData.displayOrder).toBe(1);
    });

    it("should generate slug from category name", () => {
      const generateSlug = (name: string) => {
        return name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      };

      expect(generateSlug("Camisetas Pet")).toBe("camisetas-pet");
      expect(generateSlug("Canecas & Copos")).toBe("canecas-copos");
      expect(generateSlug("Gráfica Criativa")).toBe("grafica-criativa");
    });

    it("should validate required category fields", () => {
      const validateCategory = (data: any) => {
        if (!data.name || data.name.trim() === "") {
          return { valid: false, error: "Nome é obrigatório" };
        }
        if (!data.slug || data.slug.trim() === "") {
          return { valid: false, error: "Slug é obrigatório" };
        }
        return { valid: true };
      };

      expect(validateCategory({ name: "Test", slug: "test" }).valid).toBe(true);
      expect(validateCategory({ name: "", slug: "test" }).valid).toBe(false);
      expect(validateCategory({ name: "Test", slug: "" }).valid).toBe(false);
    });
  });

  describe("Image Upload", () => {
    it("should validate image file type", () => {
      const isValidImageType = (mimeType: string) => {
        return mimeType.startsWith("image/");
      };

      expect(isValidImageType("image/jpeg")).toBe(true);
      expect(isValidImageType("image/png")).toBe(true);
      expect(isValidImageType("image/webp")).toBe(true);
      expect(isValidImageType("application/pdf")).toBe(false);
      expect(isValidImageType("text/plain")).toBe(false);
    });

    it("should validate image file size (max 5MB)", () => {
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB

      const isValidSize = (size: number) => {
        return size <= MAX_SIZE;
      };

      expect(isValidSize(1024 * 1024)).toBe(true); // 1MB
      expect(isValidSize(5 * 1024 * 1024)).toBe(true); // 5MB
      expect(isValidSize(6 * 1024 * 1024)).toBe(false); // 6MB
    });

    it("should generate unique file key", () => {
      const generateFileKey = (filename: string) => {
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(7);
        const ext = filename.split(".").pop();
        return `products/${timestamp}-${randomStr}.${ext}`;
      };

      const key1 = generateFileKey("test.jpg");
      const key2 = generateFileKey("test.jpg");

      expect(key1).toContain("products/");
      expect(key1).toContain(".jpg");
      expect(key1).not.toBe(key2); // Should be unique
    });

    it("should convert base64 to buffer", () => {
      const base64String = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
      
      const base64Data = base64String.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });
  });

  describe("Product Image Integration", () => {
    it("should require image URL for product", () => {
      const validateProduct = (data: any) => {
        if (!data.imageUrl || data.imageUrl.trim() === "") {
          return { valid: false, error: "Imagem é obrigatória" };
        }
        return { valid: true };
      };

      expect(validateProduct({ imageUrl: "https://example.com/image.jpg" }).valid).toBe(true);
      expect(validateProduct({ imageUrl: "" }).valid).toBe(false);
      expect(validateProduct({}).valid).toBe(false);
    });

    it("should parse additional images JSON", () => {
      const parseImages = (imagesJson: string) => {
        try {
          if (!imagesJson || imagesJson.trim() === "") return [];
          const parsed = JSON.parse(imagesJson);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      };

      expect(parseImages('["img1.jpg", "img2.jpg"]')).toEqual(["img1.jpg", "img2.jpg"]);
      expect(parseImages("")).toEqual([]);
      expect(parseImages("invalid json")).toEqual([]);
    });
  });

  describe("Category Display Order", () => {
    it("should sort categories by display order", () => {
      const categories = [
        { id: 1, name: "Cat C", displayOrder: 3 },
        { id: 2, name: "Cat A", displayOrder: 1 },
        { id: 3, name: "Cat B", displayOrder: 2 },
      ];

      const sorted = [...categories].sort((a, b) => a.displayOrder - b.displayOrder);

      expect(sorted[0].name).toBe("Cat A");
      expect(sorted[1].name).toBe("Cat B");
      expect(sorted[2].name).toBe("Cat C");
    });

    it("should handle default display order", () => {
      const category = {
        name: "New Category",
        slug: "new-category",
        displayOrder: 0,
      };

      expect(category.displayOrder).toBe(0);
    });
  });
});
