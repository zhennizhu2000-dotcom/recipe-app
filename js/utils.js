/* =========================================
   工具函数模块
   ========================================= */

/**
 * 生成 UUID v4
 */
function generateId() {
  return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
    ((Math.random() * 16) | 0).toString(16)
  ) + '-' + Date.now().toString(36);
}

/**
 * 格式化时间（分钟 → 可读字符串）
 * @param {number} minutes
 * @returns {string}
 */
function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '';
  if (minutes < 60) return `${minutes}分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}小时${m}分钟` : `${h}小时`;
}

/**
 * 份量换算
 * @param {Array} ingredients - [{ name, amount, unit }]
 * @param {number} fromServings - 原始份量
 * @param {number} toServings - 目标份量
 * @returns {Array} 换算后的食材列表
 */
function scaleIngredients(ingredients, fromServings, toServings) {
  if (!ingredients || !fromServings || !toServings || fromServings === toServings) {
    return ingredients || [];
  }
  const ratio = toServings / fromServings;
  return ingredients.map(ing => {
    if (ing.amount && !isNaN(ing.amount) && ing.unit !== '适量' && ing.unit !== '少许') {
      const scaled = Math.round(ing.amount * ratio * 100) / 100;
      return { ...ing, amount: scaled };
    }
    return { ...ing };
  });
}

/**
 * 压缩图片（拍照后缩小到合适大小）
 * @param {string} dataUrl - base64 图片数据
 * @param {number} maxWidth - 最大宽度（默认 1200px）
 * @param {number} quality - 图片质量 0-1（默认 0.7）
 * @returns {Promise<string>} 压缩后的 base64
 */
function compressImage(dataUrl, maxWidth = 1200, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // 限制最大宽度
      if (width > maxWidth) {
        height = Math.round(height * maxWidth / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * 校验菜谱数据
 * @param {Object} data
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateRecipe(data) {
  const errors = [];
  if (!data.name || data.name.trim().length === 0) {
    errors.push('请输入菜名');
  }
  if (data.name && data.name.length > 50) {
    errors.push('菜名不能超过50个字符');
  }
  if (!data.ingredients || data.ingredients.length === 0) {
    errors.push('请至少添加一种食材');
  }
  if (!data.steps || data.steps.length === 0) {
    errors.push('请至少添加一个烹饪步骤');
  }
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * 搜索防抖
 * @param {Function} fn
 * @param {number} delay
 * @returns {Function}
 */
function debounce(fn, delay = 300) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * 导出菜谱数据为 JSON 文件
 * @param {Array} recipes
 */
function exportToJSON(recipes) {
  const data = JSON.stringify(recipes, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const date = new Date().toISOString().slice(0, 10);
  a.download = `我的菜谱_${date}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 从 JSON 文件导入菜谱数据
 * @param {Event} event - file input event
 * @returns {Promise<Array>}
 */
function importFromJSON(event) {
  return new Promise((resolve, reject) => {
    const file = event.target.files[0];
    if (!file) {
      reject(new Error('未选择文件'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!Array.isArray(data)) {
          reject(new Error('文件格式不正确'));
          return;
        }
        resolve(data);
      } catch (err) {
        reject(new Error('文件解析失败'));
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsText(file);
  });
}

/**
 * 显示 Toast 提示
 * @param {string} msg - 消息内容
 * @param {'success'|'error'|'info'} type
 * @param {number} duration - 显示时长（ms）
 */
function showToast(msg, type = 'info', duration = 2000) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/**
 * 获取唯一分类列表（从菜谱数组中提取所有不重复的分类）
 * @param {Array} recipes
 * @returns {string[]}
 */
function getAllCategories(recipes) {
  const cats = new Set();
  recipes.forEach(r => {
    if (r.category && Array.isArray(r.category)) {
      r.category.forEach(c => cats.add(c));
    }
  });
  return Array.from(cats);
}

/**
 * 格式化日期
 * @param {string} isoStr
 * @returns {string}
 */
function formatDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

/* =========================================
   计时器全局状态
   ========================================= */
let timerState = {
  running: false,
  totalSeconds: 0,
  remainingSeconds: 0,
  interval: null,
  stepDesc: '',
  onComplete: null
};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function openTimer(minutes, stepDesc) {
  const totalSec = Math.max(1, Math.round(minutes * 60));
  timerState.totalSeconds = totalSec;
  timerState.remainingSeconds = totalSec;
  timerState.stepDesc = stepDesc || '';
  timerState.running = false;

  document.getElementById('timer-step-desc').textContent = timerState.stepDesc;
  document.getElementById('timer-display').textContent = formatTime(totalSec);
  document.getElementById('timer-bar').style.width = '100%';
  document.getElementById('timer-btn').textContent = '▶ 开始';
  document.getElementById('timer-modal').style.display = 'flex';
}

function toggleTimer() {
  const btn = document.getElementById('timer-btn');
  if (timerState.running) {
    // 暂停
    clearInterval(timerState.interval);
    timerState.running = false;
    btn.textContent = '▶ 继续';
  } else {
    // 开始/继续
    timerState.running = true;
    btn.textContent = '⏸ 暂停';
    timerState.interval = setInterval(() => {
      timerState.remainingSeconds--;
      document.getElementById('timer-display').textContent = formatTime(timerState.remainingSeconds);
      const pct = (timerState.remainingSeconds / timerState.totalSeconds) * 100;
      document.getElementById('timer-bar').style.width = Math.max(0, pct) + '%';

      if (timerState.remainingSeconds <= 0) {
        clearInterval(timerState.interval);
        timerState.running = false;
        btn.textContent = '✅ 完成';
        document.getElementById('timer-bar').style.width = '0%';
        // 震动反馈
        if (navigator.vibrate) navigator.vibrate(200);
        showToast('⏰ 时间到！', 'success', 3000);
        if (timerState.onComplete) timerState.onComplete();
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerState.interval);
  timerState.running = false;
  timerState.remainingSeconds = timerState.totalSeconds;
  document.getElementById('timer-display').textContent = formatTime(timerState.totalSeconds);
  document.getElementById('timer-bar').style.width = '100%';
  document.getElementById('timer-btn').textContent = '▶ 开始';
}

function closeTimer() {
  clearInterval(timerState.interval);
  timerState.running = false;
  document.getElementById('timer-modal').style.display = 'none';
}
