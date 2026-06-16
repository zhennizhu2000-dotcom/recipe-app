/* =========================================
   主程序 - 路由、导航、事件绑定
   ========================================= */

// === 全局状态 ===
let currentRecipes = [];       // 当前首页展示的菜谱列表
let currentRecipe = null;     // 当前查看的菜谱
let currentCategory = '';     // 当前分类筛选
let searchDebounced = null;   // 搜索防抖函数
let photoDataUrls = [];       // 编辑中上传的图片数据

// === 初始化 ===
document.addEventListener('DOMContentLoaded', async () => {
  searchDebounced = debounce(performSearch, 300);

  // 绑定搜索事件
  document.getElementById('search-input').addEventListener('input', (e) => {
    searchDebounced();
    document.getElementById('btn-search-clear').style.display = e.target.value ? 'block' : 'none';
  });

  // 监听哈希变化
  window.addEventListener('hashchange', handleRoute);

  // 加载首页
  await handleRoute();

  // 注册 select 多选变更
  document.getElementById('edit-category').addEventListener('change', (e) => {
    const selected = Array.from(e.target.options)
      .filter(o => o.selected)
      .map(o => o.value);
    renderCategoryTagsForEdit(selected);
    // 恢复为单行显示
    e.target.size = 1;
  });
});

// === 路由 ===
async function handleRoute() {
  const hash = window.location.hash || '#home';
  const [route, paramsStr] = hash.slice(1).split('?');
  const params = new URLSearchParams(paramsStr || '');

  // 隐藏所有页面
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  switch (route) {
    case 'home':
      showPage('page-home');
      await loadHomePage();
      break;
    case 'detail':
      showPage('page-detail');
      await loadDetailPage(params.get('id'));
      break;
    case 'edit':
      showPage('page-edit');
      loadEditPage(params.get('id'));
      break;
    case 'favorites':
      showPage('page-favorites');
      await loadFavoritesPage();
      break;
    case 'shopping':
      showPage('page-shopping');
      await loadShoppingPage();
      break;
    default:
      showPage('page-home');
      await loadHomePage();
  }

  // 更新底部导航高亮
  document.querySelectorAll('.nav-item').forEach(item => {
    const page = item.dataset.page;
    item.classList.toggle('active', page === route || (route === 'edit' && page === 'home') || (route === 'detail' && page === 'home'));
  });
}

function showPage(pageId) {
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
}

function navigate(page, params = '') {
  const hash = params ? `#${page}?${params}` : `#${page}`;
  window.location.hash = hash;
}

// === 首页 ===
async function loadHomePage() {
  try {
    const recipes = await getAllRecipes();
    currentRecipes = recipes;

    // 渲染分类筛选
    const categories = getAllCategories(recipes);
    document.getElementById('category-filter').innerHTML = renderCategoryTags(categories, currentCategory);

    // 渲染菜谱
    renderRecipes(recipes);
  } catch (err) {
    console.error('加载首页失败:', err);
    showToast('加载失败，请刷新重试', 'error');
  }
}

function renderRecipes(recipes) {
  const grid = document.getElementById('recipe-grid');
  if (!recipes || recipes.length === 0) {
    grid.innerHTML = renderEmptyState(currentCategory
      ? `「${currentCategory}」分类下还没有菜谱`
      : '还没有菜谱，快来添加第一个吧！');
    return;
  }

  grid.innerHTML = recipes.map(r => renderRecipeCard(r)).join('');
}

function filterByCategory(category) {
  currentCategory = category;
  // 更新 URL hash 但不触发重新加载
  const hash = category ? `#home?category=${encodeURIComponent(category)}` : '#home';
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  }

  // 重新筛选
  performSearch();
}

function performSearch() {
  const keyword = document.getElementById('search-input').value.trim();

  let filtered = [...currentRecipes];

  if (keyword) {
    const kw = keyword.toLowerCase();
    filtered = filtered.filter(r =>
      r.name.toLowerCase().includes(kw) ||
      (r.ingredients && r.ingredients.some(i => i.name && i.name.toLowerCase().includes(kw))) ||
      (r.tags && r.tags.some(t => t.toLowerCase().includes(kw))) ||
      (r.description && r.description.toLowerCase().includes(kw))
    );
  }

  if (currentCategory) {
    filtered = filtered.filter(r =>
      r.category && r.category.includes(currentCategory)
    );
  }

  renderRecipes(filtered);
}

function clearSearch() {
  document.getElementById('search-input').value = '';
  document.getElementById('btn-search-clear').style.display = 'none';
  performSearch();
  document.getElementById('search-input').focus();
}

// === 详情页 ===
let currentDetailRecipe = null;
let currentServings = 0;

async function showDetail(id) {
  navigate('detail', `id=${id}`);
}

async function loadDetailPage(id) {
  if (!id) {
    navigate('home');
    return;
  }

  try {
    const recipe = await getRecipe(id);
    if (!recipe) {
      showToast('菜谱不存在', 'error');
      navigate('home');
      return;
    }

    currentDetailRecipe = recipe;
    currentServings = recipe.servings || 2;

    document.getElementById('detail-content').innerHTML = renderRecipeDetail(recipe);
    document.getElementById('detail-content').dataset.recipeId = id;
  } catch (err) {
    console.error('加载详情失败:', err);
    showToast('加载失败', 'error');
  }
}

async function toggleFav(id) {
  try {
    const newFav = await toggleFavorite(id);
    showToast(newFav ? '已收藏 ⭐' : '已取消收藏', 'info');
    // 刷新当前页面
    if (window.location.hash.includes('detail')) {
      const recipe = await getRecipe(id);
      if (recipe) {
        currentDetailRecipe = recipe;
        document.getElementById('detail-content').innerHTML = renderRecipeDetail(recipe);
      }
    } else {
      await loadHomePage();
    }
  } catch (err) {
    showToast('操作失败', 'error');
  }
}

async function setRecipeRating(id, rating) {
  try {
    await setRating(id, rating);
    showToast(`评分 ${rating} ⭐`, 'success');
    // 刷新评分显示
    const ratingContainer = document.getElementById('detail-rating');
    if (ratingContainer) {
      ratingContainer.innerHTML = [1,2,3,4,5].map(i =>
        `<span class="star ${i <= rating ? 'active' : ''}" onclick="setRecipeRating('${id}', ${i})">★</span>`
      ).join('');
    }
  } catch (err) {
    showToast('评分失败', 'error');
  }
}

function adjustServing(delta) {
  if (!currentDetailRecipe) return;
  const newServings = Math.max(1, currentServings + delta);
  if (newServings === currentServings) return;
  currentServings = newServings;

  document.getElementById('serving-count').textContent = currentServings;

  // 重新计算食材
  const scaled = scaleIngredients(
    currentDetailRecipe.ingredients,
    currentDetailRecipe.servings || 2,
    currentServings
  );

  const list = document.getElementById('ingredient-detail-list');
  list.innerHTML = scaled.map(ing => {
    const amountStr = ing.amount ? (ing.amount % 1 === 0 ? ing.amount : ing.amount.toFixed(1)) : '';
    return `<div class="ingredient-detail-item">
      <span>${escapeHtml(ing.name)}</span>
      <span>${amountStr} ${ing.unit || ''}</span>
    </div>`;
  }).join('');
}

function editCurrentRecipe() {
  const id = currentDetailRecipe?.id;
  if (id) navigate('edit', `id=${id}`);
}

async function deleteCurrentRecipe() {
  const recipe = currentDetailRecipe;
  if (!recipe) return;

  if (!confirm(`确定要删除「${recipe.name}」吗？`)) return;

  try {
    await deleteRecipe(recipe.id);
    showToast('已删除', 'success');
    navigate('home');
  } catch (err) {
    showToast('删除失败', 'error');
  }
}

// === 编辑页 ===
async function loadEditPage(id) {
  if (id) {
    try {
      const recipe = await getRecipe(id);
      populateEditForm(recipe);
    } catch (err) {
      showToast('加载失败', 'error');
      navigate('home');
    }
  } else {
    populateEditForm(null);
  }
}

async function saveRecipe() {
  const data = collectFormData();

  // 校验
  const validation = validateRecipe(data);
  if (!validation.valid) {
    showToast(validation.errors.join('；'), 'error');
    return;
  }

  try {
    if (window._editingId) {
      // 更新
      await updateRecipe(window._editingId, data);
      showToast('已更新 ✅', 'success');
      navigate('detail', `id=${window._editingId}`);
    } else {
      // 新增
      const newId = await addRecipe(data);
      showToast('已新增 ✅', 'success');
      navigate('detail', `id=${newId}`);
    }
  } catch (err) {
    console.error('保存失败:', err);
    showToast('保存失败，请重试', 'error');
  }
}

// === 图片上传 ===
async function handlePhotoUpload(event) {
  const files = event.target.files;
  if (!files || files.length === 0) return;

  const container = document.getElementById('edit-photos');

  for (const file of files) {
    try {
      const dataUrl = await readFileAsDataURL(file);
      const compressed = await compressImage(dataUrl);
      photoDataUrls.push(compressed);

      const wrap = document.createElement('div');
      wrap.className = 'photo-thumb-wrap';
      wrap.innerHTML = `
        <img class="photo-thumb" src="${compressed}">
        <button class="photo-thumb-remove" onclick="removePhoto(${photoDataUrls.length - 1})">✕</button>
      `;
      container.appendChild(wrap);
    } catch (err) {
      console.error('图片处理失败:', err);
      showToast('部分图片上传失败', 'error');
    }
  }

  event.target.value = '';
}

function removePhoto(index) {
  const container = document.getElementById('edit-photos');
  const wraps = container.querySelectorAll('.photo-thumb-wrap');
  if (wraps[index]) {
    wraps[index].remove();
    photoDataUrls[index] = null; // 标记为删除
  }
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// === 收藏页 ===
async function loadFavoritesPage() {
  try {
    const recipes = await getAllRecipes();
    const favs = recipes.filter(r => r.favorite);
    const grid = document.getElementById('favorites-grid');

    if (favs.length === 0) {
      grid.innerHTML = renderEmptyState('还没有收藏的菜谱', true);
    } else {
      grid.innerHTML = favs.map(r => renderRecipeCard(r)).join('');
    }
  } catch (err) {
    console.error('加载收藏失败:', err);
    showToast('加载失败', 'error');
  }
}

// === 购物清单页 ===
async function loadShoppingPage() {
  try {
    const recipes = await getAllRecipes();
    renderShoppingListSelect(recipes);
    document.getElementById('shopping-result').innerHTML = '';
  } catch (err) {
    console.error('加载购物清单失败:', err);
  }
}

async function generateShoppingList() {
  const checkboxes = document.querySelectorAll('#shopping-recipe-list input[type="checkbox"]:checked');
  const ids = Array.from(checkboxes).map(cb => cb.value);

  if (ids.length === 0) {
    showToast('请至少选择一个菜谱', 'error');
    return;
  }

  try {
    const items = await getShoppingList(ids);
    renderShoppingResult(items);

    if (items.length === 0) {
      showToast('所选菜谱没有食材信息', 'info');
    } else {
      showToast(`已生成 ${items.length} 种食材`, 'success');
    }
  } catch (err) {
    console.error('生成购物清单失败:', err);
    showToast('生成失败', 'error');
  }
}

function updateShoppingCheck() {
  // 更新生成按钮状态
}

// === 导入导出 ===
async function exportData() {
  try {
    const recipes = await getAllRecipes();
    const exportRecipes = recipes.map(r => ({
      ...r,
      // 确保导出数据干净
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined
    }));
    exportToJSON(exportRecipes);
    showToast(`已导出 ${recipes.length} 个菜谱`, 'success');
  } catch (err) {
    showToast('导出失败', 'error');
  }
}

async function importData(event) {
  try {
    const data = await importFromJSON(event);
    if (!Array.isArray(data) || data.length === 0) {
      showToast('文件没有有效数据', 'error');
      return;
    }

    const count = await importRecipes(data);
    showToast(`成功导入 ${count} 个菜谱 🎉`, 'success');

    // 刷新首页
    await loadHomePage();

    // 如果当前在首页导航，刷新显示
    if (window.location.hash === '#home' || !window.location.hash) {
      // 已刷新
    }
  } catch (err) {
    showToast('导入失败: ' + err.message, 'error');
  }

  event.target.value = '';
}

// === select 多选展开 ===
function toggleSelectSize(select) {
  if (select.size === 1) {
    select.size = 8;
  } else {
    select.size = 1;
  }
}

// 点击外部关闭 select 展开
document.addEventListener('click', (e) => {
  if (!e.target.closest('.form-group') && !e.target.closest('select')) {
    const select = document.getElementById('edit-category');
    if (select.size > 1) select.size = 1;
  }
});
