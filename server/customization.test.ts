import { describe, it, expect } from "vitest";

describe("Product Customization", () => {
  it("should validate customization schema structure", () => {
    const customizationFields = {
      fields: [
        { name: "petName", label: "Nome do Pet", type: "text", required: true },
        { name: "nameColor", label: "Cor do Nome", type: "text", required: true },
        { name: "shirtColor", label: "Cor da Camiseta", type: "select", required: true },
        { name: "size", label: "Tamanho", type: "select", required: true },
        { name: "observations", label: "Observações", type: "textarea", required: false },
      ],
    };

    expect(customizationFields.fields).toHaveLength(5);
    expect(customizationFields.fields[0].name).toBe("petName");
    expect(customizationFields.fields[0].required).toBe(true);
    expect(customizationFields.fields[4].required).toBe(false);
  });

  it("should validate required customization fields", () => {
    const customization = {
      petName: "Luna",
      nameColor: "Rosa",
      shirtColor: "branco",
      size: "m",
      observations: "",
    };

    const requiredFields = ["petName", "nameColor", "shirtColor", "size"];
    const isValid = requiredFields.every((field) => {
      const value = customization[field as keyof typeof customization];
      return value && value.trim() !== "";
    });

    expect(isValid).toBe(true);
  });

  it("should reject customization with missing required fields", () => {
    const customization = {
      petName: "Luna",
      nameColor: "",
      shirtColor: "branco",
      size: "m",
      observations: "",
    };

    const requiredFields = ["petName", "nameColor", "shirtColor", "size"];
    const isValid = requiredFields.every((field) => {
      const value = customization[field as keyof typeof customization];
      return value && value.trim() !== "";
    });

    expect(isValid).toBe(false);
  });

  it("should accept valid shirt color options", () => {
    const validColors = ["branco", "preto", "rosa", "azul", "amarelo", "verde", "cinza"];
    const testColor = "rosa";

    expect(validColors).toContain(testColor);
  });

  it("should accept valid size options", () => {
    const validSizes = ["pp", "p", "m", "g", "gg", "xgg"];
    const testSize = "g";

    expect(validSizes).toContain(testSize);
  });

  it("should allow optional observations field to be empty", () => {
    const customization = {
      petName: "Thor",
      nameColor: "Dourado",
      shirtColor: "preto",
      size: "gg",
      observations: "",
    };

    expect(customization.observations).toBe("");
    expect(typeof customization.observations).toBe("string");
  });

  it("should serialize customization data to JSON", () => {
    const customization = {
      petName: "Mel",
      nameColor: "Rosa",
      shirtColor: "branco",
      size: "p",
      observations: "Adicionar laço rosa",
    };

    const serialized = JSON.stringify(customization);
    const deserialized = JSON.parse(serialized);

    expect(deserialized.petName).toBe("Mel");
    expect(deserialized.observations).toBe("Adicionar laço rosa");
  });

  it("should handle customization in cart item structure", () => {
    const cartItem = {
      id: 9,
      name: "Camiseta Meu Pet",
      price: 89.0,
      imageUrl: "/produtos/produto1imagem1.jpg",
      quantity: 1,
      customization: {
        petName: "Luna",
        nameColor: "Rosa",
        shirtColor: "branco",
        size: "m",
        observations: "Com bandana",
      },
    };

    expect(cartItem.customization).toBeDefined();
    expect(cartItem.customization.petName).toBe("Luna");
    expect(cartItem.customization.shirtColor).toBe("branco");
  });

  it("should differentiate between customized and non-customized products", () => {
    const customizedProduct = {
      id: 9,
      customizable: 1,
      customizationFields: '{"fields":[]}',
    };

    const normalProduct = {
      id: 1,
      customizable: 0,
      customizationFields: null,
    };

    expect(customizedProduct.customizable).toBe(1);
    expect(normalProduct.customizable).toBe(0);
  });

  it("should validate product has customization configuration", () => {
    const product = {
      id: 9,
      name: "Camiseta Meu Pet",
      customizable: 1,
      customizationFields: JSON.stringify({
        fields: [
          { name: "petName", required: true },
          { name: "size", required: true },
        ],
      }),
    };

    const config = JSON.parse(product.customizationFields);
    expect(config.fields).toHaveLength(2);
    expect(config.fields[0].name).toBe("petName");
  });
});
