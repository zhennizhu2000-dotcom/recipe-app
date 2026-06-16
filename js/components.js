/* =========================================
   UI 组件渲染模块
   ========================================= */

/**
 * 渲染菜谱卡片（网格/列表视图）
 * @param {Object} recipe
 * @param {'grid'|'list'} viewMode
 * @returns {string} HTML 字符串
 */
function renderRecipeCard(recipe, viewMode = 'grid') {
  const delay = Math.random() * 0.15;
  const hasPhoto = recipe.photos && recipe.photos.length > 0;
  const categoryStr = recipe.category && recipe.category.length > 0
    ? recipe.category[0] : '';

  return `
    <div class="recipe-card" style="animation-delay: ${delay}s"
         onclick="showDetail('${recipe.id}')">
      ${hasPhoto
        ? `<img class="recipe-card-img" src="${recipe.photos[0]}" alt="${escapeHtml(recipe.name)}" loading="lazy">`
        : `<div class="recipe-card-img-placeholder">🍽️</div>`
      }
      <div class="recipe-card-body">
        <div class="recipe-card-header">
          <div class="recipe-card-name">${escapeHtml(recipe.name)}</div>
          <button class="recipe-card-fav" onclick="event.stopPropagation(); toggleFav('${recipe.id}')">
            ${recipe.favorite ? '⭐' : '☆'}
          </button>
        </div>
        <div class="recipe-card-meta">
          ${recipe.prepTime || recipe.cookTime
            ? `<span>⏱ ${formatDuration((recipe.prepTime || 0) + (recipe.cookTime || 0))}</span>`
            : ''}
          ${categoryStr ? `<span>📌 ${escapeHtml(categoryStr)}</span>` : ''}
          ${recipe.rating ? `<span>⭐${recipe.rating}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

/**
 * 渲染空状态
 * @param {string} message
 * @param {boolean} showAddButton
 * @returns {string}
 */
function renderEmptyState(message = '还没有菜谱', showAddButton = true) {
  return `
    <div class="empty-state">
      <div class="empty-icon">🍽️</div>
      <p>${message}</p>
      ${showAddButton ? '<button class="btn-primary" onclick="navigate(\'edit\')">+ 添加菜谱</button>' : ''}
    </div>
  `;
}

/**
 * 渲染分类筛选标签
 * @param {string[]} categories
 * @param {string} activeCategory
 * @returns {string}
 */
function renderCategoryTags(categories, activeCategory = '') {
  const catIcons = {
    '川菜': '🌶️', '粤菜': '🥬', '湘菜': '🔥', '苏菜': '🦐',
    '浙菜': '🐟', '闽菜': '🍲', '徽菜': '🥘', '鲁菜': '🥟',
    '东北菜': '🍖', '西北菜': '🥩', '日料': '🍣', '韩餐': '🥬',
    '西餐': '🥗', '东南亚': '🍜', '早餐': '🌅', '午餐': '☀️',
    '晚餐': '🌙', '甜品': '🍰', '饮品': '🥤', '小食': '🍿',
    '主食': '🍚', '汤羹': '🥣', '凉菜': '🥒', '烘焙': '🥖'
  };

  let html = `<button class="category-tag ${!activeCategory ? 'active' : ''}"
    onclick="filterByCategory('')">全部</button>`;

  categories.forEach(cat => {
    const icon = catIcons[cat] || '📌';
    html += `<button class="category-tag ${activeCategory === cat ? 'active' : ''}"
      onclick="filterByCategory('${escapeHtml(cat)}')">${icon} ${escapeHtml(cat)}</button>`;
  });

  return html;
}

/**
 * 渲染菜谱详情页面
 * @param {Object} recipe
 * @returns {string} HTML
 */
function renderRecipeDetail(recipe) {
  const hasPhotos = recipe.photos && recipe.photos.length > 0;
  const stars = '⭐'.repeat(recipe.rating || 0);

  // 图片轮播
  let photoHtml = '';
  if (hasPhotos) {
    photoHtml = `<div class="detail-photo-nav">
      <img class="detail-photo" src="${recipe.photos[0]}" alt="${escapeHtml(recipe.name)}">
      ${recipe.photos.length > 1
        ? `<div class="detail-photo-count">1 / ${recipe.photos.length}</div>`
        : ''}
    </div>`;
  } else {
    photoHtml = `<div class="detail-photo-placeholder">🍽️</div>`;
  }

  // 信息区
  const infoItems = [];
  if (recipe.prepTime) infoItems.push(`<span class="detail-info-item">🔪 准备 ${formatDuration(recipe.prepTime)}</span>`);
  if (recipe.cookTime) infoItems.push(`<span class="detail-info-item">🍳 烹饪 ${formatDuration(recipe.cookTime)}</span>`);
  infoItems.push(`<span class="detail-info-item">👥 ${recipe.servings || 2}人份</span>`);
  const diffMap = { easy: '🌟 简单', medium: '🌟🌟 中等', hard: '🌟🌟🌟 困难' };
  infoItems.push(`<span class="detail-info-item">${diffMap[recipe.difficulty] || '🌟🌟 中等'}</span>`);

  // 食材（可调份量）
  let ingredientsHtml = '';
  if (recipe.ingredients && recipe.ingredients.length > 0) {
    recipe.ingredients.forEach(ing => {
      const amountStr = ing.amount ? (ing.amount % 1 === 0 ? ing.amount : ing.amount.toFixed(1)) : '';
      ingredientsHtml += `<div class="ingredient-detail-item">
        <span>${escapeHtml(ing.name)}</span>
        <span>${amountStr} ${ing.unit || ''}</span>
      </div>`;
    });
  }

  // 步骤
  let stepsHtml = '';
  if (recipe.steps && recipe.steps.length > 0) {
    recipe.steps.forEach((step, i) => {
      stepsHtml += `<div class="step-detail-item">
        <div class="step-number">${i + 1}</div>
        <div class="step-content">
          <div>${escapeHtml(step.description)}</div>
          ${step.timerMin ? `<button class="step-timer-btn" onclick="openTimer(${step.timerMin}, '${escapeHtml(step.description)}')">⏲️ ${formatDuration(step.timerMin)}</button>` : ''}
        </div>
      </div>`;
    });
  }

  // 分类标签
  const catsHtml = recipe.category && recipe.category.length > 0
    ? recipe.category.map(c => `<span class="tag-item">${escapeHtml(c)}</span>`).join('')
    : '';

  const dateStr = recipe.createdAt ? `添加于 ${formatDate(recipe.createdAt)}` : '';

  return `
    ${photoHtml}
    <div class="detail-section">
      <div class="detail-name">${escapeHtml(recipe.name)}</div>
      ${recipe.description ? `<div class="detail-desc">${escapeHtml(recipe.description)}</div>` : ''}
      <div class="detail-info-row">${infoItems.join('')}</div>
      ${recipe.category && recipe.category.length > 0 ? `<div class="tag-list mt-8">${catsHtml}</div>` : ''}
      <div class="detail-rating" id="detail-rating">
        ${[1,2,3,4,5].map(i =>
          `<span class="star ${i <= (recipe.rating || 0) ? 'active' : ''}" onclick="setRecipeRating('${recipe.id}', ${i})">★</span>`
        ).join('')}
      </div>
      <div class="mt-8" style="font-size:12px;color:var(--text-light)">${dateStr}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-header">📋 食材清单</div>
      <div class="serving-control">
        <span>份量：</span>
        <button onclick="adjustServing(-1)">−</button>
        <span class="serving-count" id="serving-count">${recipe.servings || 2}</span>
        <button onclick="adjustServing(1)">+</button>
        <span style="font-size:13px;color:var(--text-secondary)">人份</span>
      </div>
      <div id="ingredient-detail-list">${ingredientsHtml}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-header">👨‍🍳 烹饪步骤</div>
      <div id="step-detail-list">${stepsHtml}</div>
    </div>

    ${recipe.tips ? `
    <div class="detail-section">
      <div class="detail-section-header">💡 小贴士</div>
      <div class="detail-tips">${escapeHtml(recipe.tips)}</div>
    </div>` : ''}
  `;
}

/**
 * 渲染编辑表单（填充已有菜谱数据）
 * @param {Object|null} recipe - null 表示新增模式
 */
function populateEditForm(recipe) {
  if (!recipe) {
    // 新增模式 - 清空表单
    document.getElementById('edit-title').textContent = '新增菜谱';
    document.getElementById('edit-name').value = '';
    document.getElementById('edit-desc').value = '';
    document.getElementById('edit-category').selectedIndex = -1;
    document.getElementById('edit-category-tags').innerHTML = '';
    document.getElementById('edit-difficulty').value = 'medium';
    document.getElementById('edit-prep-time').value = '';
    document.getElementById('edit-cook-time').value = '';
    document.getElementById('edit-servings').value = '2';
    document.getElementById('edit-tags').value = '';
    document.getElementById('edit-photos').innerHTML = '';
    document.getElementById('ingredient-list').innerHTML = '';
    document.getElementById('step-list').innerHTML = '';
    document.getElementById('edit-tips').value = '';

    addIngredient();
    addStep();
    window._editingId = null;
    return;
  }

  // 编辑模式
  document.getElementById('edit-title').textContent = '编辑菜谱';
  document.getElementById('edit-name').value = recipe.name || '';
  document.getElementById('edit-desc').value = recipe.description || '';

  // 分类多选
  const select = document.getElementById('edit-category');
  const options = select.options;
  for (let i = 0; i < options.length; i++) {
    options[i].selected = recipe.category && recipe.category.includes(options[i].value);
  }
  renderCategoryTagsForEdit(recipe.category || []);

  document.getElementById('edit-difficulty').value = recipe.difficulty || 'medium';
  document.getElementById('edit-prep-time').value = recipe.prepTime || '';
  document.getElementById('edit-cook-time').value = recipe.cookTime || '';
  document.getElementById('edit-servings').value = recipe.servings || 2;
  document.getElementById('edit-tags').value = (recipe.tags || []).join(', ');
  document.getElementById('edit-tips').value = recipe.tips || '';

  // 照片
  const photosContainer = document.getElementById('edit-photos');
  photosContainer.innerHTML = '';
  if (recipe.photos && recipe.photos.length > 0) {
    recipe.photos.forEach((photo, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'photo-thumb-wrap';
      wrap.innerHTML = `
        <img class="photo-thumb" src="${photo}">
        <button class="photo-thumb-remove" onclick="removePhoto(${i})">✕</button>
      `;
      photosContainer.appendChild(wrap);
    });
  }

  // 食材
  const ingList = document.getElementById('ingredient-list');
  ingList.innerHTML = '';
  if (recipe.ingredients && recipe.ingredients.length > 0) {
    recipe.ingredients.forEach((ing, i) => {
      addIngredient(ing.name, ing.amount, ing.unit);
    });
  } else {
    addIngredient();
  }

  // 步骤
  const stepList = document.getElementById('step-list');
  stepList.innerHTML = '';
  if (recipe.steps && recipe.steps.length > 0) {
    recipe.steps.forEach((step, i) => {
      addStep(step.description, step.timerMin);
    });
  } else {
    addStep();
  }

  window._editingId = recipe.id;
}

/**
 * 为编辑表单渲染已选的分类标签
 */
function renderCategoryTagsForEdit(selectedCategories) {
  const container = document.getElementById('edit-category-tags');
  container.innerHTML = selectedCategories.map(cat =>
    `<span class="tag-item">${escapeHtml(cat)}</span>`
  ).join('');
}

/**
 * 添加食材行
 */
function addIngredient(name = '', amount = '', unit = '') {
  const list = document.getElementById('ingredient-list');
  const index = list.children.length;
  const div = document.createElement('div');
  div.className = 'ingredient-row';
  div.dataset.index = index;
  div.innerHTML = `
    <input type="text" class="form-input ing-name" placeholder="食材名称" list="ingredient-suggestions" value="${escapeHtml(name)}">
    <input type="number" class="form-input ing-amount" placeholder="用量" step="0.1" min="0" value="${amount}">
    <select class="form-input ing-unit">
      ${['克','千克','毫升','升','个','只','条','片','块','根','颗','瓣','把','勺','汤匙','茶匙','碗','杯','适量','少许']
        .map(u => `<option value="${u}" ${unit === u ? 'selected' : ''}>${u}</option>`).join('')}
    </select>
    <button class="btn-icon btn-remove" onclick="removeIngredient(this)">✕</button>
  `;
  list.appendChild(div);
}

/**
 * 移除食材行
 */
function removeIngredient(btn) {
  const row = btn.closest('.ingredient-row');
  if (row && row.parentElement.children.length > 1) {
    row.remove();
    // 重新索引
    reindexIngredients();
  } else {
    showToast('至少保留一种食材', 'error');
  }
}

function reindexIngredients() {
  // 不需要物理索引，删除即可
}

/**
 * 添加步骤行
 */
function addStep(description = '', timerMin = '') {
  const list = document.getElementById('step-list');
  const index = list.children.length + 1;
  const div = document.createElement('div');
  div.className = 'step-edit-item';
  div.innerHTML = `
    <div class="step-edit-number">${index}</div>
    <div class="step-edit-content">
      <textarea class="form-input form-textarea step-desc" rows="2" placeholder="描述这一步做什么..." style="min-height:50px">${escapeHtml(description)}</textarea>
      <div class="step-timer-input">
        ⏲️ <input type="number" class="step-timer" placeholder="0" min="0" value="${timerMin}"> 分钟
      </div>
      <div class="step-actions">
        <button onclick="moveStepUp(this)" title="上移">↑ 上移</button>
        <button onclick="moveStepDown(this)" title="下移">↓ 下移</button>
        <button onclick="removeStep(this)" title="删除" style="color:#ff4444">✕ 删除</button>
      </div>
    </div>
  `;
  list.appendChild(div);
}

/**
 * 移除步骤
 */
function removeStep(btn) {
  const item = btn.closest('.step-edit-item');
  const list = item.parentElement;
  if (list.children.length > 1) {
    item.remove();
    reindexSteps();
  } else {
    showToast('至少保留一个步骤', 'error');
  }
}

/**
 * 上移步骤
 */
function moveStepUp(btn) {
  const item = btn.closest('.step-edit-item');
  const prev = item.previousElementSibling;
  if (prev) {
    item.parentElement.insertBefore(item, prev);
    reindexSteps();
  }
}

/**
 * 下移步骤
 */
function moveStepDown(btn) {
  const item = btn.closest('.step-edit-item');
  const next = item.nextElementSibling;
  if (next) {
    item.parentElement.insertBefore(next, item);
    reindexSteps();
  }
}

/**
 * 重新编号步骤
 */
function reindexSteps() {
  const items = document.querySelectorAll('.step-edit-item');
  items.forEach((item, i) => {
    item.querySelector('.step-edit-number').textContent = i + 1;
  });
}

/**
 * 从表单收集菜谱数据
 * @returns {Object}
 */
function collectFormData() {
  // 基本字段
  const data = {
    name: document.getElementById('edit-name').value.trim(),
    description: document.getElementById('edit-desc').value.trim(),
    difficulty: document.getElementById('edit-difficulty').value,
    prepTime: parseInt(document.getElementById('edit-prep-time').value) || 0,
    cookTime: parseInt(document.getElementById('edit-cook-time').value) || 0,
    servings: parseInt(document.getElementById('edit-servings').value) || 2,
    tips: document.getElementById('edit-tips').value.trim()
  };

  // 分类
  const select = document.getElementById('edit-category');
  data.category = Array.from(select.options)
    .filter(o => o.selected)
    .map(o => o.value);

  // 标签
  const tagsStr = document.getElementById('edit-tags').value.trim();
  data.tags = tagsStr ? tagsStr.split(/[,，]/).map(t => t.trim()).filter(Boolean) : [];

  // 照片
  const photoImgs = document.querySelectorAll('#edit-photos .photo-thumb');
  data.photos = Array.from(photoImgs).map(img => img.src);

  // 食材
  const ingRows = document.querySelectorAll('.ingredient-row');
  data.ingredients = Array.from(ingRows).map(row => ({
    name: row.querySelector('.ing-name').value.trim(),
    amount: parseFloat(row.querySelector('.ing-amount').value) || 0,
    unit: row.querySelector('.ing-unit').value
  })).filter(ing => ing.name); // 过滤空食材

  // 步骤
  const stepItems = document.querySelectorAll('.step-edit-item');
  data.steps = Array.from(stepItems).map((item, i) => ({
    order: i + 1,
    description: item.querySelector('.step-desc').value.trim(),
    timerMin: parseInt(item.querySelector('.step-timer').value) || 0
  })).filter(s => s.description); // 过滤空步骤

  return data;
}

/**
 * 渲染购物清单的选单页面
 * @param {Array} recipes
 */
function renderShoppingListSelect(recipes) {
  const container = document.getElementById('shopping-recipe-list');
  if (!recipes || recipes.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>还没有菜谱，先去添加吧</p></div>';
    return;
  }

  container.innerHTML = recipes.map(r => `
    <div class="shopping-recipe-item">
      <input type="checkbox" id="shop-${r.id}" value="${r.id}" onchange="updateShoppingCheck()">
      <label for="shop-${r.id}">${escapeHtml(r.name)}</label>
    </div>
  `).join('');
}

/**
 * 渲染购物清单结果
 * @param {Array} items - 合并后的食材列表
 */
function renderShoppingResult(items) {
  const container = document.getElementById('shopping-result');
  if (!items || items.length === 0) {
    container.innerHTML = '';
    return;
  }

  // 按类别分组（简单按食材类型分组）
  const groups = {
    '🥩 肉类': [],
    '🥬 蔬菜': [],
    '🧂 调味品': [],
    '🌾 主食': [],
    '🥚 蛋奶': [],
    '🍎 水果': [],
    '🫘 豆制品': [],
    '🫙 干货': [],
    '📦 其他': []
  };

  // 简单分类映射
  const categoryMap = {
    '猪肉':'🥩 肉类','牛肉':'🥩 肉类','羊肉':'🥩 肉类','鸡肉':'🥩 肉类','鸭肉':'🥩 肉类','排骨':'🥩 肉类','五花肉':'🥩 肉类',
    '白菜':'🥬 蔬菜','青菜':'🥬 蔬菜','菠菜':'🥬 蔬菜','生菜':'🥬 蔬菜','油菜':'🥬 蔬菜','空心菜':'🥬 蔬菜',
    '番茄':'🥬 蔬菜','土豆':'🥬 蔬菜','胡萝卜':'🥬 蔬菜','白萝卜':'🥬 蔬菜','黄瓜':'🥬 蔬菜','茄子':'🥬 蔬菜',
    '青椒':'🥬 蔬菜','辣椒':'🥬 蔬菜','洋葱':'🥬 蔬菜','大葱':'🥬 蔬菜','生姜':'🥬 蔬菜','大蒜':'🥬 蔬菜',
    '豆腐':'🫘 豆制品','豆干':'🫘 豆制品','腐竹':'🫘 豆制品',
    '鸡蛋':'🥚 蛋奶','牛奶':'🥚 蛋奶','酸奶':'🥚 蛋奶','芝士':'🥚 蛋奶',
    '酱油':'🧂 调味品','生抽':'🧂 调味品','老抽':'🧂 调味品','料酒':'🧂 调味品','醋':'🧂 调味品',
    '盐':'🧂 调味品','糖':'🧂 调味品','蚝油':'🧂 调味品','淀粉':'🧂 调味品','豆瓣酱':'🧂 调味品',
    '大米':'🌾 主食','面粉':'🌾 主食','面条':'🌾 主食','米粉':'🌾 主食','面包':'🌾 主食',
    '油':'🧂 调味品','食用油':'🧂 调味品'
  };

  items.forEach(item => {
    const cat = categoryMap[item.name] || '📦 其他';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(item);
  });

  let html = '';
  for (const [groupName, groupItems] of Object.entries(groups)) {
    if (groupItems.length === 0) continue;
    html += `<div class="shopping-group">
      <div class="shopping-group-title">${groupName}</div>`;
    groupItems.forEach(item => {
      const amountStr = item.amountText || (item.amount ? (item.amount % 1 === 0 ? item.amount : item.amount.toFixed(1)) + (item.unit ? ' ' + item.unit : '') : '');
      html += `<div class="shopping-item">
        <input type="checkbox" onchange="this.parentElement.classList.toggle('checked')">
        <span>${escapeHtml(item.name)}</span>
        ${amountStr ? `<span class="amount">${escapeHtml(amountStr)}</span>` : ''}
      </div>`;
    });
    html += '</div>';
  }

  container.innerHTML = html || '<p style="color:var(--text-secondary);text-align:center;padding:20px">请选择菜谱</p>';
}

/**
 * HTML 转义（防止 XSS）
 */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
