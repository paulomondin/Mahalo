import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './drizzle/schema.ts';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

// Buscar categoria "Camisetas"
const categories = await db.select().from(schema.categories);
const camisetasCategory = categories.find(c => c.name === 'Camisetas');

if (!camisetasCategory) {
  console.log('Categoria Camisetas não encontrada!');
  process.exit(1);
}

// Configuração dos campos de personalização
const customizationFields = JSON.stringify({
  fields: [
    { name: 'petName', label: 'Nome do Pet', type: 'text', required: true },
    { name: 'nameColor', label: 'Cor do Nome', type: 'text', required: true },
    { name: 'shirtColor', label: 'Cor da Camiseta', type: 'select', required: true, options: ['branco', 'preto', 'rosa', 'azul', 'amarelo', 'verde', 'cinza'] },
    { name: 'size', label: 'Tamanho', type: 'select', required: true, options: ['pp', 'p', 'm', 'g', 'gg', 'xgg'] },
    { name: 'observations', label: 'Observações', type: 'textarea', required: false }
  ]
});

// Inserir produto personalizável
await db.insert(schema.products).values({
  name: 'Camiseta Meu Pet',
  slug: 'camiseta-meu-pet',
  description: 'Camiseta personalizada com a foto e nome do seu pet! Envie 1 foto e o nome do seu pet para realizarmos a personalização. Informe a cor da arte desejada e, caso queira acrescentar algum acessório no pet, descreva no campo observações do pedido.',
  price: 8900, // R$ 89,00
  compareAtPrice: 11900, // R$ 119,00 (desconto de 25%)
  categoryId: camisetasCategory.id,
  imageUrl: '/produtos/produto1imagem1.jpg', // Usar imagem existente temporariamente
  images: JSON.stringify(['/produtos/produto2imagem1.jpg', '/produtos/produto3imagem1.jpg']),
  stock: 50,
  weight: 200,
  featured: 1,
  active: 1,
  customizable: 1,
  customizationFields: customizationFields
});

console.log('✅ Produto personalizável "Camiseta Meu Pet" criado com sucesso!');

await connection.end();
