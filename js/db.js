/* =========================================
   IndexedDB 数据库封装
   ========================================= */

const DB_NAME = 'RecipeAppDB';
const DB_VERSION = 1;
const STORE_NAME = 'recipes';

/**
 * 打开/初始化 IndexedDB 数据库
 * @returns {Promise<IDBDatabase>}
 */
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        // 创建对象仓库，使用 id 作为 keyPath
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        // 创建索引
        store.createIndex('name', 'name', { unique: false });
        store.createIndex('favorite', 'favorite', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('category', 'category', { unique: false, multiEntry: true });
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });
}

/**
 * 获取所有菜谱（按创建时间倒序）
 * @returns {Promise<Array>}
 */
async function getAllRecipes() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('createdAt');
    const request = index.openCursor(null, 'prev'); // 倒序

    const recipes = [];
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        recipes.push(cursor.value);
        cursor.continue();
      } else {
        resolve(recipes);
      }
    };
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

/**
 * 获取单个菜谱
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function getRecipe(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

/**
 * 新增菜谱
 * @param {Object} recipe - 菜谱数据（不含 id/createdAt/updatedAt）
 * @returns {Promise<string>} 新菜谱的 id
 */
async function addRecipe(recipe) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    const now = new Date().toISOString();
    const data = {
      ...recipe,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
      favorite: recipe.favorite || false,
      rating: recipe.rating || 0,
      photos: recipe.photos || [],
      category: recipe.category || [],
      tags: recipe.tags || [],
      ingredients: recipe.ingredients || [],
      steps: recipe.steps || [],
      prepTime: recipe.prepTime || 0,
      cookTime: recipe.cookTime || 0,
      servings: recipe.servings || 2,
      difficulty: recipe.difficulty || 'medium'
    };

    const request = store.add(data);
    request.onsuccess = () => resolve(data.id);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

/**
 * 更新菜谱
 * @param {string} id
 * @param {Object} updates - 要更新的字段
 * @returns {Promise<void>}
 */
async function updateRecipe(id, updates) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const existing = getRequest.result;
      if (!existing) {
        reject(new Error('菜谱不存在'));
        return;
      }

      const updated = {
        ...existing,
        ...updates,
        id, // 确保 id 不变
        updatedAt: new Date().toISOString()
      };

      const putRequest = store.put(updated);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(putRequest.error);
    };
    getRequest.onerror = () => reject(getRequest.error);
    transaction.oncomplete = () => db.close();
  });
}

/**
 * 删除菜谱
 * @param {string} id
 * @returns {Promise<void>}
 */
async function deleteRecipe(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

/**
 * 切换收藏状态
 * @param {string} id
 * @returns {Promise<boolean>} 新的收藏状态
 */
async function toggleFavorite(id) {
  const recipe = await getRecipe(id);
  if (!recipe) throw new Error('菜谱不存在');
  const newFav = !recipe.favorite;
  await updateRecipe(id, { favorite: newFav });
  return newFav;
}

/**
 * 设置评分
 * @param {string} id
 * @param {number} rating - 1-5
 */
async function setRating(id, rating) {
  const r = Math.max(1, Math.min(5, Math.round(rating)));
  await updateRecipe(id, { rating: r });
}

/**
 * 搜索菜谱（多维筛选）
 * @param {Object} filters
 * @param {string} [filters.keyword] - 关键词（匹配名称和食材）
 * @param {string} [filters.category] - 分类筛选
 * @param {boolean} [filters.favorite] - 仅收藏
 * @returns {Promise<Array>}
 */
async function searchRecipes(filters = {}) {
  let recipes = await getAllRecipes();

  if (filters.favorite) {
    recipes = recipes.filter(r => r.favorite);
  }

  if (filters.category) {
    recipes = recipes.filter(r =>
      r.category && r.category.includes(filters.category)
    );
  }

  if (filters.keyword && filters.keyword.trim()) {
    const kw = filters.keyword.trim().toLowerCase();
    recipes = recipes.filter(r => {
      // 匹配菜名
      if (r.name.toLowerCase().includes(kw)) return true;
      // 匹配食材
      if (r.ingredients && r.ingredients.some(i =>
        i.name && i.name.toLowerCase().includes(kw)
      )) return true;
      // 匹配标签
      if (r.tags && r.tags.some(t =>
        t.toLowerCase().includes(kw)
      )) return true;
      // 匹配简介
      if (r.description && r.description.toLowerCase().includes(kw)) return true;
      return false;
    });
  }

  return recipes;
}

/**
 * 生成购物清单（合并多菜谱的食材）
 * @param {string[]} recipeIds
 * @returns {Promise<Array<{ name: string, amount: number, unit: string, recipes: string[] }>>}
 */
async function getShoppingList(recipeIds) {
  const merged = new Map();

  for (const id of recipeIds) {
    const recipe = await getRecipe(id);
    if (!recipe || !recipe.ingredients) continue;

    for (const ing of recipe.ingredients) {
      const key = `${ing.name}|${ing.unit}`;
      if (merged.has(key)) {
        const existing = merged.get(key);
        // 只有可量化的才累加
        if (ing.amount && !isNaN(ing.amount) && ing.unit !== '适量' && ing.unit !== '少许') {
          existing.amount = Math.round((existing.amount + ing.amount) * 100) / 100;
        } else if (ing.unit === '适量' || ing.unit === '少许') {
          // 保持原样，标记
          existing.amountText = ing.unit;
        }
        if (!existing.recipes.includes(recipe.name)) {
          existing.recipes.push(recipe.name);
        }
      } else {
        merged.set(key, {
          name: ing.name,
          amount: (ing.amount && !isNaN(ing.amount)) ? ing.amount : null,
          unit: ing.unit || '',
          amountText: (ing.unit === '适量' || ing.unit === '少许') ? ing.unit : null,
          recipes: [recipe.name]
        });
      }
    }
  }

  return Array.from(merged.values());
}

/**
 * 批量导入菜谱（用于 JSON 导入）
 * @param {Array} recipes - 菜谱数组
 * @returns {Promise<number>} 导入数量
 */
async function importRecipes(recipes) {
  let count = 0;
  for (const r of recipes) {
    try {
      // 生成新 ID 防止覆盖
      const { id, createdAt, updatedAt, ...data } = r;
      await addRecipe(data);
      count++;
    } catch (e) {
      console.warn('导入失败:', e);
    }
  }
  return count;
}
