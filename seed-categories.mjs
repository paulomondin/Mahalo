import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

// Categorias principais e suas subcategorias
const categoriesData = [
  {
    name: "Essenciais e Presentes",
    slug: "essenciais-presentes",
    description: "Presentes essenciais para todas as ocasiões",
    subcategories: [
      { name: "Canecas", slug: "canecas" },
      { name: "Garrafas", slug: "garrafas" },
      { name: "Kits Presente", slug: "kits-presente" },
      { name: "Acessórios", slug: "acessorios" },
    ],
  },
  {
    name: "Copos e Cia",
    slug: "copos-cia",
    description: "Copos e acessórios personalizados",
    subcategories: [
      { name: "Copos Long Drink", slug: "copos-long-drink" },
      { name: "Taças", slug: "tacas" },
      { name: "Copos de Vidro", slug: "copos-vidro" },
      { name: "Copos Térmicos", slug: "copos-termicos" },
    ],
  },
  {
    name: "Gráfica Criativa",
    slug: "grafica-criativa",
    description: "Produtos gráficos personalizados",
    subcategories: [
      { name: "Convites", slug: "convites" },
      { name: "Cartões", slug: "cartoes" },
      { name: "Adesivos", slug: "adesivos" },
      { name: "Banners", slug: "banners" },
    ],
  },
  {
    name: "Camisetas",
    slug: "camisetas",
    description: "Camisetas personalizadas para todas as idades",
    subcategories: [
      { name: "Camisetas Infantis", slug: "camisetas-infantis" },
      { name: "Camisetas Adulto", slug: "camisetas-adulto" },
      { name: "Camisetas Pet", slug: "camisetas-pet" },
      { name: "Camisetas Casal", slug: "camisetas-casal" },
    ],
  },
  {
    name: "Momentos Especiais",
    slug: "momentos-especiais",
    description: "Produtos para momentos únicos",
    subcategories: [
      { name: "Casamento", slug: "casamento" },
      { name: "Aniversário", slug: "aniversario" },
      { name: "Chá de Bebê", slug: "cha-bebe" },
      { name: "Formatura", slug: "formatura" },
    ],
  },
];

console.log("Populando categorias e subcategorias...");

for (const category of categoriesData) {
  // Inserir categoria principal
  const [result] = await connection.execute(
    "INSERT INTO categories (name, slug, description, parentId, displayOrder) VALUES (?, ?, ?, NULL, ?)",
    [category.name, category.slug, category.description, categoriesData.indexOf(category)]
  );
  
  const parentId = result.insertId;
  console.log(`✓ Categoria criada: ${category.name} (ID: ${parentId})`);
  
  // Inserir subcategorias
  for (const subcategory of category.subcategories) {
    await connection.execute(
      "INSERT INTO categories (name, slug, parentId, displayOrder) VALUES (?, ?, ?, ?)",
      [subcategory.name, subcategory.slug, parentId, category.subcategories.indexOf(subcategory)]
    );
    console.log(`  ✓ Subcategoria criada: ${subcategory.name}`);
  }
}

console.log("\n✅ Todas as categorias e subcategorias foram criadas com sucesso!");
await connection.end();
