import { drizzle } from "drizzle-orm/mysql2";
import { products, categories } from "./drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

async function seedRealProducts() {
  console.log("Cadastrando produtos reais da Mahalo...");

  const allCategories = await db.select().from(categories);
  const coposCategory = allCategories.find(c => c.slug === "copos-e-cia");
  
  await db.delete(products);

  await db.insert(products).values([
    {
      name: "Garrafa Térmica Personalizada - Dinda/Madrinha",
      slug: "garrafa-termica-personalizada",
      description: "Garrafa térmica 500ml personalizada com nomes. Perfeita para presentear padrinhos e madrinhas. Mantém a temperatura por até 12 horas.",
      price: 5990,
      imageUrl: "/produtos/produto1imagem1.jpg",
      categoryId: coposCategory?.id || 1,
      stock: 50,
      featured: true,
    },
    {
      name: "Garrafa Infantil Personalizada - Personagens",
      slug: "garrafa-infantil-personalizada",
      description: "Garrafa infantil 400ml com personagens favoritos (Stitch, Homem-Aranha). Personalizada com nome da criança.",
      price: 4990,
      imageUrl: "/produtos/produto2imagem1.jpg",
      categoryId: coposCategory?.id || 1,
      stock: 80,
      featured: true,
    },
    {
      name: "Kit Presente Premium - Caneca + Garrafa + Caneta",
      slug: "kit-presente-premium",
      description: "Kit completo: caneca personalizada com tampa de bambu, garrafa térmica e caneta elegante. Tudo personalizado.",
      price: 12990,
      imageUrl: "/produtos/produto3imagem1.jpg",
      categoryId: allCategories.find(c => c.slug === "essenciais-e-presentes")?.id || 1,
      stock: 30,
      featured: true,
    },
    {
      name: "Chaveiro Personalizado Madeira - Duplo",
      slug: "chaveiro-personalizado-madeira",
      description: "Chaveiros de madeira personalizados com nomes. Perfeitos para casais, mães e filhas.",
      price: 3990,
      imageUrl: "/produtos/produto1imagem3.jpg",
      categoryId: allCategories.find(c => c.slug === "essenciais-e-presentes")?.id || 1,
      stock: 100,
      featured: true,
    },
    {
      name: "Caneca Personalizada com Tampa Bambu",
      slug: "caneca-personalizada-bambu",
      description: "Caneca 350ml com tampa de bambu e alça de madeira. Design delicado com flores e borboletas.",
      price: 4990,
      imageUrl: "/produtos/produto3imagem2.jpg",
      categoryId: coposCategory?.id || 1,
      stock: 60,
      featured: true,
    }
  ]);

  console.log("Produtos reais cadastrados!");
}

seedRealProducts().catch(console.error);
