import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './drizzle/schema.ts';
import { eq } from 'drizzle-orm';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

// URLs das imagens no CDN
const imageUrl = 'https://files.manuscdn.com/user_upload_by_module/session_file/310419663031854887/TDYxANehYpxHowTZ.jpg';
const additionalImages = [
  'https://files.manuscdn.com/user_upload_by_module/session_file/310419663031854887/hBCavqugEQsYdDBe.jpg',
  'https://files.manuscdn.com/user_upload_by_module/session_file/310419663031854887/juslVTpqxuDIwiwL.jpg',
  'https://files.manuscdn.com/user_upload_by_module/session_file/310419663031854887/yeQUXJoQOjZIzrOa.jpg',
  'https://files.manuscdn.com/user_upload_by_module/session_file/310419663031854887/jxeJdmoOeZiPVuJp.jpg'
];

// Atualizar produto "Camiseta Meu Pet"
await db.update(schema.products)
  .set({
    imageUrl: imageUrl,
    images: JSON.stringify(additionalImages)
  })
  .where(eq(schema.products.name, 'Camiseta Meu Pet'));

console.log('✅ Produto "Camiseta Meu Pet" atualizado com imagens geradas por IA!');
console.log('Imagem principal:', imageUrl);
console.log('Galeria:', additionalImages.length, 'imagens adicionais');

await connection.end();
