import { drizzle } from "drizzle-orm/mysql2";
import { categories, products } from "./drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

async function seed() {
  console.log("🌱 Populando banco de dados...");

  // Inserir categorias
  const cats = await db.insert(categories).values([
    {
      name: "Essenciais e Presentes",
      slug: "essenciais-presentes",
      description: "Presentes personalizados para todas as ocasiões",
      displayOrder: 1,
    },
    {
      name: "Copos e Cia",
      slug: "copos-cia",
      description: "Canecas, copos e garrafas personalizadas",
      displayOrder: 2,
    },
    {
      name: "Gráfica Criativa",
      slug: "grafica-criativa",
      description: "Materiais gráficos e papelaria personalizada",
      displayOrder: 3,
    },
    {
      name: "Camisetas",
      slug: "camisetas",
      description: "Camisetas personalizadas com suas fotos e artes",
      displayOrder: 4,
    },
    {
      name: "Momentos Especiais",
      slug: "momentos-especiais",
      description: "Produtos para celebrar momentos únicos",
      displayOrder: 5,
    },
    {
      name: "Datas Especiais",
      slug: "datas-especiais",
      description: "Presentes para datas comemorativas",
      displayOrder: 6,
    },
  ]);

  console.log("✅ Categorias inseridas");

  // Inserir produtos
  await db.insert(products).values([
    {
      name: "Caneca Personalizada com Foto",
      slug: "caneca-personalizada-foto",
      description: "Caneca de cerâmica branca 325ml com sua foto favorita. Impressão de alta qualidade e durabilidade.",
      price: 3850,
      compareAtPrice: 4500,
      categoryId: 2,
      imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=800",
      stock: 50,
      weight: 350,
      featured: 1,
      active: 1,
    },
    {
      name: "Kit Presente Personalizado Premium",
      slug: "kit-presente-premium",
      description: "Kit completo com caneca, caderno e caneta personalizados em embalagem especial.",
      price: 8990,
      categoryId: 1,
      imageUrl: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800",
      stock: 30,
      weight: 600,
      featured: 1,
      active: 1,
    },
    {
      name: "Copo Térmico Personalizado 500ml",
      slug: "copo-termico-500ml",
      description: "Copo térmico em aço inox com tampa. Mantém bebidas quentes por 6h e frias por 12h.",
      price: 5990,
      compareAtPrice: 7990,
      categoryId: 2,
      imageUrl: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800",
      stock: 45,
      weight: 280,
      featured: 1,
      active: 1,
    },
    {
      name: "Camiseta Personalizada Premium",
      slug: "camiseta-personalizada-premium",
      description: "Camiseta 100% algodão com impressão digital de alta qualidade. Disponível em vários tamanhos.",
      price: 7990,
      categoryId: 4,
      imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800",
      stock: 60,
      weight: 200,
      featured: 1,
      active: 1,
    },
    {
      name: "Quadro Personalizado Via Láctea",
      slug: "quadro-via-lactea",
      description: "Quadro decorativo com mapa estelar personalizado da data especial. Moldura em MDF.",
      price: 5490,
      categoryId: 5,
      imageUrl: "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800",
      stock: 25,
      weight: 400,
      featured: 1,
      active: 1,
    },
    {
      name: "Almofada Personalizada 40x40cm",
      slug: "almofada-personalizada",
      description: "Almofada com capa personalizada em tecido antialérgico. Inclui enchimento.",
      price: 4990,
      categoryId: 1,
      imageUrl: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800",
      stock: 40,
      weight: 300,
      featured: 1,
      active: 1,
    },
    {
      name: "Agenda Personalizada 2026",
      slug: "agenda-2026",
      description: "Agenda anual com capa personalizada, 200 páginas e acabamento de luxo.",
      price: 6990,
      categoryId: 3,
      imageUrl: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=800",
      stock: 35,
      weight: 450,
      featured: 1,
      active: 1,
    },
    {
      name: "Garrafa Térmica LED Personalizada",
      slug: "garrafa-termica-led",
      description: "Garrafa térmica 500ml com display LED de temperatura e personalização completa.",
      price: 8990,
      compareAtPrice: 11990,
      categoryId: 2,
      imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800",
      stock: 20,
      weight: 320,
      featured: 1,
      active: 1,
    },
  ]);

  console.log("✅ Produtos inseridos");
  console.log("🎉 Banco de dados populado com sucesso!");
}

seed().catch(console.error);
