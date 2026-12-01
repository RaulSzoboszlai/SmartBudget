import { ApiError } from '../client';
import { delay, getCurrentUserId, loadDb, saveDb } from './db';

export async function getAll() {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  return db.categories
    .filter((c) => c.userId === null || c.userId === userId)
    .map(({ id, name, type, isCustom }) => ({ id, name, type, isCustom }));
}

export async function create({ name, type }) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const cleanName = String(name || '').trim();

  if (!cleanName) {
    throw new ApiError(400, 'Numele categoriei este obligatoriu.', {
      name: 'Numele categoriei este obligatoriu.',
    });
  }

  const validType = type === 'income' ? 'income' : 'expense';
  const duplicate = db.categories.some(
    (c) =>
      (c.userId === null || c.userId === userId) &&
      c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) {
    throw new ApiError(409, 'Există deja o categorie cu acest nume.');
  }

  const cat = {
    id: db.nextIds.category++,
    userId,
    name: cleanName,
    type: validType,
    isCustom: true,
  };
  db.categories.push(cat);
  saveDb(db);

  return { id: cat.id, name: cat.name, type: cat.type, isCustom: true };
}

export async function update(id, { name, type }) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const cat = db.categories.find((c) => c.id === Number(id));
  if (!cat) {
    throw new ApiError(404, 'Categoria nu a fost găsită.');
  }
  if (!cat.isCustom || cat.userId !== userId) {
    throw new ApiError(403, 'Categoriile predefinite nu pot fi modificate.');
  }

  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new ApiError(400, 'Numele categoriei este obligatoriu.');
  }

  cat.name = cleanName;
  if (type === 'income' || type === 'expense') {
    cat.type = type;
  }
  saveDb(db);
  return { id: cat.id, name: cat.name, type: cat.type, isCustom: true };
}

export async function remove(id) {
  await delay();
  const db = loadDb();
  const userId = getCurrentUserId(db);
  const idx = db.categories.findIndex((c) => c.id === Number(id));
  if (idx === -1) {
    throw new ApiError(404, 'Categoria nu a fost găsită.');
  }
  const cat = db.categories[idx];
  if (!cat.isCustom || cat.userId !== userId) {
    throw new ApiError(403, 'Categoriile predefinite nu pot fi șterse.');
  }
  db.categories.splice(idx, 1);
  saveDb(db);
  return null;
}
