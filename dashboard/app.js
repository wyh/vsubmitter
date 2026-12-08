/**
 * vsubmitter Dashboard Workbench Controller (v1.4.0)
 * Two-Tab Workbench:
 * - Tab 1 (video): 小红书 / 抖音 / 微信视频号 / B站 (视频 + 横竖封面 + 文案)
 * - Tab 2 (image): 微信公众号贴图 / 知乎想法 (多图自然排序 + 标题 + 正文内容 + 话题)
 */

const VIDEO_PLATFORMS = ['xiaohongshu', 'douyin', 'wechat_channels', 'bilibili'];
const IMAGE_PLATFORMS = ['wechat_mp', 'zhihu'];

// Global State
let activeMode = 'video'; // 'video' | 'image'
let currentVideoFile = null;
let currentCoverVertical = null;
let currentCoverHorizontal = null;
let currentMpImages = [];
let platformTabsStatus = {};

// Mode Tab Elements
const tabBtnVideo = document.getElementById('tabBtnVideo');
const tabBtnImage = document.getElementById('tabBtnImage');
const platformsCardTitle = document.getElementById('platformsCardTitle');
const actionCard = document.getElementById('actionCard');
const heroBtnIcon = document.getElementById('heroBtnIcon');
const heroBtnTitle = document.getElementById('heroBtnTitle');
const heroBtnSubtitle = document.getElementById('heroBtnSubtitle');

// ── Video Tab Elements ────────────────────────────────────────────────────────
const rawMarkdownEl = document.getElementById('rawMarkdown');
const mdFileInput = document.getElementById('mdFileInput');
const mdDropzone = document.getElementById('mdDropzone');
const mdDropIdle = document.getElementById('mdDropIdle');
const mdLoaded = document.getElementById('mdLoaded');
const mdFileName = document.getElementById('mdFileName');
const mdFileSize = document.getElementById('mdFileSize');
const btnChangeMd = document.getElementById('btnChangeMd');
const btnRemoveMd = document.getElementById('btnRemoveMd');

const fieldTitleEl = document.getElementById('fieldTitle');
const fieldDescEl = document.getElementById('fieldDescription');
const fieldTagsEl = document.getElementById('fieldTags');
const tagsPillsContainer = document.getElementById('tagsPillsContainer');

const titleCharCountEl = document.getElementById('titleCharCount');
const descCharCountEl = document.getElementById('descCharCount');
const tagsCountEl = document.getElementById('tagsCount');

const badgeXhs = document.getElementById('badgeXhs');
const badgeDy = document.getElementById('badgeDy');
const badgeWx = document.getElementById('badgeWx');
const badgeBili = document.getElementById('badgeBili');

// Video File Elements
const videoFileInput = document.getElementById('videoFileInput');
const videoDropzone = document.getElementById('videoDropzone');
const videoDropIdle = document.getElementById('videoDropIdle');
const videoLoaded = document.getElementById('videoLoaded');
const videoFileName = document.getElementById('videoFileName');
const videoFileSize = document.getElementById('videoFileSize');
const btnChangeVideo = document.getElementById('btnChangeVideo');
const btnRemoveVideo = document.getElementById('btnRemoveVideo');

// Vertical Cover Elements
const coverVerticalFileInput = document.getElementById('coverVerticalFileInput');
const coverVerticalDropzone = document.getElementById('coverVerticalDropzone');
const coverVerticalDropIdle = document.getElementById('coverVerticalDropIdle');
const coverVerticalLoaded = document.getElementById('coverVerticalLoaded');
const coverVerticalPreviewImg = document.getElementById('coverVerticalPreviewImg');
const coverVerticalFileName = document.getElementById('coverVerticalFileName');
const coverVerticalFileSize = document.getElementById('coverVerticalFileSize');
const btnChangeCoverVertical = document.getElementById('btnChangeCoverVertical');
const btnRemoveCoverVertical = document.getElementById('btnRemoveCoverVertical');

// Horizontal Cover Elements
const coverHorizontalFileInput = document.getElementById('coverHorizontalFileInput');
const coverHorizontalDropzone = document.getElementById('coverHorizontalDropzone');
const coverHorizontalDropIdle = document.getElementById('coverHorizontalDropIdle');
const coverHorizontalLoaded = document.getElementById('coverHorizontalLoaded');
const coverHorizontalPreviewImg = document.getElementById('coverHorizontalPreviewImg');
const coverHorizontalFileName = document.getElementById('coverHorizontalFileName');
const coverHorizontalFileSize = document.getElementById('coverHorizontalFileSize');
const btnChangeCoverHorizontal = document.getElementById('btnChangeCoverHorizontal');
const btnRemoveCoverHorizontal = document.getElementById('btnRemoveCoverHorizontal');

// ── Image Post (贴图) Tab Elements ────────────────────────────────────────────
const mpImagesFileInput = document.getElementById('mpImagesFileInput');
const mpImagesDropzone = document.getElementById('mpImagesDropzone');
const mpImagesDropIdle = document.getElementById('mpImagesDropIdle');
const mpImagesLoaded = document.getElementById('mpImagesLoaded');
const mpImagesGrid = document.getElementById('mpImagesGrid');
const mpImagesCountBadge = document.getElementById('mpImagesCountBadge');
const btnAddMoreMpImages = document.getElementById('btnAddMoreMpImages');
const btnSortMpImages = document.getElementById('btnSortMpImages');
const btnClearMpImages = document.getElementById('btnClearMpImages');

const imgMdFileInput = document.getElementById('imgMdFileInput');
const imgMdDropzone = document.getElementById('imgMdDropzone');
const btnPickImgMd = document.getElementById('btnPickImgMd');
const imgMdLoadedBadge = document.getElementById('imgMdLoadedBadge');
const imgMdFileName = document.getElementById('imgMdFileName');
const imgRawMarkdownEl = document.getElementById('imgRawMarkdown');

const imgFieldTitleEl = document.getElementById('imgFieldTitle');
const imgFieldDescEl = document.getElementById('imgFieldDescription');
const imgFieldTagsEl = document.getElementById('imgFieldTags');
const imgTagsPillsContainer = document.getElementById('imgTagsPillsContainer');

const imgTitleCharCountEl = document.getElementById('imgTitleCharCount');
const imgDescCharCountEl = document.getElementById('imgDescCharCount');
const imgTagsCountEl = document.getElementById('imgTagsCount');
const badgeMp = document.getElementById('badgeMp');
const badgeMpDesc = document.getElementById('badgeMpDesc');

// Shared Action Buttons & Console
const btnLoadDemo = document.getElementById('btnLoadDemo');
const btnClearAll = document.getElementById('btnClearAll');
const btnRefreshStatus = document.getElementById('btnRefreshStatus');
const btnSubmitAll = document.getElementById('btnSubmitAll');
const btnClearLogs = document.getElementById('btnClearLogs');
const chkAutoOpenTab = document.getElementById('chkAutoOpenTab');
const logListEl = document.getElementById('logList');
const logSummaryBadge = document.getElementById('logSummaryBadge');

// ── Mode Switching (Video Tab vs Image Tab) ───────────────────────────────────
function updateHeroButtonIdle() {
  if (activeMode === 'image') {
    heroBtnIcon.textContent = '🖼️';
    heroBtnTitle.textContent = '一键同步贴图到所选平台';
    heroBtnSubtitle.textContent = '自动按序上传图片并填入标题、正文与话题至公众号贴图 / 知乎想法';
    btnSubmitAll.classList.add('is-image-mode');
    actionCard?.classList.add('is-image-mode');
  } else {
    heroBtnIcon.textContent = '🚀';
    heroBtnTitle.textContent = '一键同步视频到所选平台';
    heroBtnSubtitle.textContent = '自动注入视频、标题、描述、话题与横竖封面至已勾选的视频平台';
    btnSubmitAll.classList.remove('is-image-mode');
    actionCard?.classList.remove('is-image-mode');
  }
}

function setActiveMode(mode, { persist = true } = {}) {
  activeMode = mode === 'image' ? 'image' : 'video';

  tabBtnVideo.classList.toggle('active', activeMode === 'video');
  tabBtnVideo.setAttribute('aria-selected', String(activeMode === 'video'));
  tabBtnImage.classList.toggle('active', activeMode === 'image');
  tabBtnImage.setAttribute('aria-selected', String(activeMode === 'image'));

  document.querySelectorAll('[data-mode-panel]').forEach(el => {
    const panelMode = el.getAttribute('data-mode-panel');
    el.classList.toggle('hidden', panelMode !== activeMode);
  });

  if (platformsCardTitle) {
    platformsCardTitle.textContent = activeMode === 'image'
      ? '贴图目标平台与状态检测'
      : '视频分发平台与状态检测';
  }

  if (!btnSubmitAll.disabled) {
    updateHeroButtonIdle();
  }

  if (persist) {
    chrome.storage.local.set({ activeMode });
  }
}

tabBtnVideo.addEventListener('click', () => setActiveMode('video'));
tabBtnImage.addEventListener('click', () => setActiveMode('image'));

// ── Bulletproof Markdown & Tags Parser ────────────────────────────────────────
function parseMarkdownContent(text) {
  if (!text || !text.trim()) {
    return { title: '', description: '', tags: [] };
  }

  const raw = text.trim();
  let tags = [];
  let textWithoutTags = raw;

  // 1. Tag Section Regex (Matches # Tags, Tags:, 话题标签:, 标签:, etc.)
  const tagSectionRegex = /(?:^|\n)#*\s*(?:话题标签|话题|标签|tags?|hashtags?)[:：]?\s*\n*([\s\S]*?)(?=\n+#*\s*(?:标题|描述|正文|简介|$)|$)/i;
  const tagMatch = raw.match(tagSectionRegex);

  if (tagMatch) {
    const rawTagBlock = tagMatch[1].trim();
    tags = rawTagBlock
      .split(/[\n,，、;；\s#]+/)
      .map(t => t.trim())
      .filter(t => t.length > 0 && !/^(?:tags?|话题|标签|hashtags?)$/i.test(t));
    textWithoutTags = raw.replace(tagSectionRegex, '\n');
  }

  // 2. Also capture inline #tag from the text
  const inlineHashtags = textWithoutTags.match(/#([\p{L}\p{N}_\-]+)/gu);
  if (inlineHashtags) {
    for (const ht of inlineHashtags) {
      const clean = ht.replace(/^#/, '').trim();
      if (clean && !tags.includes(clean)) tags.push(clean);
    }
  }
  tags = Array.from(new Set(tags));

  // 3. Title Extraction
  let title = '';
  const inlineTitle = textWithoutTags.match(/(?:^|\n)#*\s*标题[:：]?\s*([^\n]+)/i);
  if (inlineTitle && inlineTitle[1].trim() && !/^(?:描述|正文|简介|tags?|话题|标签)/i.test(inlineTitle[1].trim())) {
    title = inlineTitle[1].trim().replace(/^#+\s*/, '');
  } else {
    const multiTitle = textWithoutTags.match(/(?:^|\n)#*\s*标题[:：]?\s*\n+([^\n]+)/i);
    if (multiTitle && multiTitle[1].trim()) {
      title = multiTitle[1].trim().replace(/^#+\s*/, '');
    }
  }

  // 4. Description Extraction
  let description = '';
  const descMatch = textWithoutTags.match(/(?:^|\n)#*\s*(?:描述|正文|简介)[:：]?\s*\n*([\s\S]*?)(?=\n+#*\s*(?:标题|tags?|话题|标签)|$)/i);
  if (descMatch && descMatch[1].trim()) {
    description = descMatch[1].trim();
  } else {
    const lines = textWithoutTags.split('\n');
    const result = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        if (result.length > 0) result.push('');
        continue;
      }
      if (trimmed === title || (title && trimmed.includes(title))) continue;
      if (/^#*\s*(?:标题|描述|正文|简介|tags?|话题|标签)[:：]?$/i.test(trimmed)) continue;
      result.push(line);
    }
    description = result.join('\n').trim();
  }

  return { title, description, tags };
}

function calcWechatTitleLength(str) {
  let halfUnits = 0;
  for (const ch of (str || '')) {
    halfUnits += ch.charCodeAt(0) <= 127 ? 1 : 2;
  }
  return Math.ceil(halfUnits / 2);
}

function parseTagsString(str) {
  if (!str) return [];
  const parts = str.split(/[\n,，、;；\s#]+/);
  return Array.from(new Set(parts.map(p => p.replace(/^#/, '').trim()))).filter(Boolean);
}

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderTagPillsTo(container, tags) {
  if (!container) return;
  container.innerHTML = '';
  tags.forEach(tag => {
    const item = document.createElement('span');
    item.className = 'tag-item';
    item.innerHTML = `#${escapeHtml(tag)} <span class="tag-close" data-tag="${escapeHtml(tag)}">×</span>`;
    container.appendChild(item);
  });
}

// ── Video Tab Form Counters ───────────────────────────────────────────────────
function updateVideoFieldCounters() {
  const title = fieldTitleEl.value;
  const desc = fieldDescEl.value;
  const tagsStr = fieldTagsEl.value;

  titleCharCountEl.textContent = `${title.length} 字`;
  descCharCountEl.textContent = `${desc.length} 字`;

  badgeXhs.className = `limit-badge ${title.length > 20 ? 'warn' : ''}`;
  badgeDy.className = `limit-badge ${title.length > 30 ? 'warn' : ''}`;
  badgeWx.className = `limit-badge ${(title.length < 6 || title.length > 16) ? 'warn' : ''}`;
  badgeBili.className = `limit-badge ${title.length > 80 ? 'warn' : ''}`;

  const tags = parseTagsString(tagsStr);
  tagsCountEl.textContent = `${tags.length} 个标签`;
  const badgeDyTags = document.getElementById('badgeDyTags');
  if (badgeDyTags) {
    badgeDyTags.className = `limit-badge ${tags.length > 5 ? 'warn' : ''}`;
  }
  renderTagPillsTo(tagsPillsContainer, tags);
  saveDraftVideo();
}

function handleVideoMarkdownInput() {
  const parsed = parseMarkdownContent(rawMarkdownEl.value);
  fieldTitleEl.value = parsed.title;
  fieldDescEl.value = parsed.description;
  fieldTagsEl.value = parsed.tags.map(t => `#${t}`).join(' ');
  updateVideoFieldCounters();
}

tagsPillsContainer.addEventListener('click', (e) => {
  if (e.target.classList.contains('tag-close')) {
    const removeTag = e.target.getAttribute('data-tag');
    const tags = parseTagsString(fieldTagsEl.value).filter(t => t !== removeTag);
    fieldTagsEl.value = tags.map(t => `#${t}`).join(' ');
    updateVideoFieldCounters();
  }
});

// ── Image Post (贴图) Tab Form Counters ───────────────────────────────────────
function updateImageFieldCounters() {
  const title = imgFieldTitleEl.value;
  const desc = imgFieldDescEl.value;
  const tagsStr = imgFieldTagsEl.value;

  imgTitleCharCountEl.textContent = `${title.length} 字`;
  imgDescCharCountEl.textContent = `${desc.length} 字`;

  if (badgeMp) {
    const mpLen = calcWechatTitleLength(title);
    badgeMp.className = `limit-badge ${mpLen > 20 ? 'warn' : ''}`;
    badgeMp.textContent = `公众号贴图: ${mpLen}/20字`;
  }
  if (badgeMpDesc) {
    badgeMpDesc.className = `limit-badge ${desc.length > 1000 ? 'warn' : ''}`;
  }

  const tags = parseTagsString(tagsStr);
  imgTagsCountEl.textContent = `${tags.length} 个标签`;
  renderTagPillsTo(imgTagsPillsContainer, tags);
  saveDraftImage();
}

function handleImageMarkdownInput() {
  const parsed = parseMarkdownContent(imgRawMarkdownEl.value);
  imgFieldTitleEl.value = parsed.title;
  imgFieldDescEl.value = parsed.description;
  imgFieldTagsEl.value = parsed.tags.map(t => `#${t}`).join(' ');
  updateImageFieldCounters();
}

imgTagsPillsContainer.addEventListener('click', (e) => {
  if (e.target.classList.contains('tag-close')) {
    const removeTag = e.target.getAttribute('data-tag');
    const tags = parseTagsString(imgFieldTagsEl.value).filter(t => t !== removeTag);
    imgFieldTagsEl.value = tags.map(t => `#${t}`).join(' ');
    updateImageFieldCounters();
  }
});

// ── File Reading Helpers ──────────────────────────────────────────────────────
function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file, 'UTF-8');
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function setupDragDrop(el, onDropFiles) {
  if (!el) return;
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragover');
  });
  el.addEventListener('dragleave', () => el.classList.remove('dragover'));
  el.addEventListener('drop', async (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
      await onDropFiles(e.dataTransfer.files);
    }
  });
}

// ── Video Tab Markdown Dropzone ───────────────────────────────────────────────
async function setVideoMarkdownFile(file) {
  try {
    const text = await readFileAsText(file);
    rawMarkdownEl.value = text;
    handleVideoMarkdownInput();

    mdDropIdle.classList.add('hidden');
    mdLoaded.classList.remove('hidden');
    mdFileName.textContent = file.name;
    mdFileSize.textContent = formatBytes(file.size);
    addConsoleLog('info', `📄 [视频] Markdown 文案已载入: ${file.name} (${formatBytes(file.size)})`);
  } catch (err) {
    addConsoleLog('error', `❌ 读取 Markdown 文件失败: ${err.message}`);
  }
}

mdDropzone.addEventListener('click', () => mdFileInput.click());
btnChangeMd.addEventListener('click', (e) => {
  e.stopPropagation();
  mdFileInput.click();
});
mdFileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) await setVideoMarkdownFile(e.target.files[0]);
});
setupDragDrop(mdDropzone, async (files) => {
  if (files.length > 0) await setVideoMarkdownFile(files[0]);
});
btnRemoveMd.addEventListener('click', (e) => {
  e.stopPropagation();
  mdFileInput.value = '';
  rawMarkdownEl.value = '';
  handleVideoMarkdownInput();
  mdLoaded.classList.add('hidden');
  mdDropIdle.classList.remove('hidden');
  addConsoleLog('info', '已移除视频 Markdown 文件');
});

// ── Image Tab Markdown Import ─────────────────────────────────────────────────
async function setImageMarkdownFile(file) {
  try {
    const text = await readFileAsText(file);
    imgRawMarkdownEl.value = text;
    handleImageMarkdownInput();

    imgMdLoadedBadge?.classList.remove('hidden');
    if (imgMdFileName) {
      imgMdFileName.textContent = `已导入：${file.name}`;
      imgMdFileName.classList.remove('hidden');
    }
    addConsoleLog('info', `📄 [贴图] Markdown 文案已载入: ${file.name} (${formatBytes(file.size)})`);
  } catch (err) {
    addConsoleLog('error', `❌ 读取 Markdown 文件失败: ${err.message}`);
  }
}

btnPickImgMd?.addEventListener('click', () => imgMdFileInput.click());
imgMdDropzone?.addEventListener('click', () => imgMdFileInput.click());
imgMdFileInput?.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) {
    await setImageMarkdownFile(e.target.files[0]);
    imgMdFileInput.value = '';
  }
});
setupDragDrop(imgMdDropzone, async (files) => {
  if (files.length > 0) await setImageMarkdownFile(files[0]);
});

// ── Video File Handlers ───────────────────────────────────────────────────────
videoDropzone.addEventListener('click', () => videoFileInput.click());
btnChangeVideo.addEventListener('click', (e) => {
  e.stopPropagation();
  videoFileInput.click();
});
videoFileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) await setVideoFile(e.target.files[0]);
});
setupDragDrop(videoDropzone, async (files) => {
  if (files.length > 0) await setVideoFile(files[0]);
});

async function setVideoFile(file) {
  if (file.size > 80 * 1024 * 1024) {
    addConsoleLog('warn', `⚠️ 视频文件较大 (${formatBytes(file.size)})，若注入超时建议在各后台手动拖入`);
  }
  const dataUrl = await readFileAsDataURL(file);
  currentVideoFile = {
    name: file.name,
    type: file.type || 'video/mp4',
    size: file.size,
    dataUrl
  };

  videoDropIdle.classList.add('hidden');
  videoLoaded.classList.remove('hidden');
  videoFileName.textContent = file.name;
  videoFileSize.textContent = formatBytes(file.size);
  addConsoleLog('info', `🎬 视频文件已载入: ${file.name} (${formatBytes(file.size)})`);
}

btnRemoveVideo.addEventListener('click', (e) => {
  e.stopPropagation();
  currentVideoFile = null;
  videoFileInput.value = '';
  videoLoaded.classList.add('hidden');
  videoDropIdle.classList.remove('hidden');
  addConsoleLog('info', '已移除选中的视频文件');
});

// ── Vertical Cover Handlers ───────────────────────────────────────────────────
coverVerticalDropzone.addEventListener('click', () => coverVerticalFileInput.click());
btnChangeCoverVertical.addEventListener('click', (e) => {
  e.stopPropagation();
  coverVerticalFileInput.click();
});
coverVerticalFileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) await setVerticalCover(e.target.files[0]);
});
setupDragDrop(coverVerticalDropzone, async (files) => {
  if (files.length > 0) await setVerticalCover(files[0]);
});

async function setVerticalCover(file) {
  const dataUrl = await readFileAsDataURL(file);
  currentCoverVertical = {
    name: file.name || 'vertical_cover.png',
    type: file.type || 'image/png',
    size: file.size,
    dataUrl
  };

  coverVerticalDropIdle.classList.add('hidden');
  coverVerticalLoaded.classList.remove('hidden');
  coverVerticalPreviewImg.src = dataUrl;
  coverVerticalFileName.textContent = currentCoverVertical.name;
  coverVerticalFileSize.textContent = formatBytes(file.size);
  addConsoleLog('info', `📱 竖版封面已载入: ${currentCoverVertical.name}`);
}

btnRemoveCoverVertical.addEventListener('click', (e) => {
  e.stopPropagation();
  currentCoverVertical = null;
  coverVerticalFileInput.value = '';
  coverVerticalLoaded.classList.add('hidden');
  coverVerticalDropIdle.classList.remove('hidden');
  coverVerticalPreviewImg.src = '';
});

// ── Horizontal Cover Handlers ─────────────────────────────────────────────────
coverHorizontalDropzone.addEventListener('click', () => coverHorizontalFileInput.click());
btnChangeCoverHorizontal.addEventListener('click', (e) => {
  e.stopPropagation();
  coverHorizontalFileInput.click();
});
coverHorizontalFileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) await setHorizontalCover(e.target.files[0]);
});
setupDragDrop(coverHorizontalDropzone, async (files) => {
  if (files.length > 0) await setHorizontalCover(files[0]);
});

async function setHorizontalCover(file) {
  const dataUrl = await readFileAsDataURL(file);
  currentCoverHorizontal = {
    name: file.name || 'horizontal_cover.png',
    type: file.type || 'image/png',
    size: file.size,
    dataUrl
  };

  coverHorizontalDropIdle.classList.add('hidden');
  coverHorizontalLoaded.classList.remove('hidden');
  coverHorizontalPreviewImg.src = dataUrl;
  coverHorizontalFileName.textContent = currentCoverHorizontal.name;
  coverHorizontalFileSize.textContent = formatBytes(file.size);
  addConsoleLog('info', `🖥️ 横版封面已载入: ${currentCoverHorizontal.name}`);
}

btnRemoveCoverHorizontal.addEventListener('click', (e) => {
  e.stopPropagation();
  currentCoverHorizontal = null;
  coverHorizontalFileInput.value = '';
  coverHorizontalLoaded.classList.add('hidden');
  coverHorizontalDropIdle.classList.remove('hidden');
  coverHorizontalPreviewImg.src = '';
});

// ── Image Post Multi-Image Handlers (Natural 1→2→3 Filename Sort) ─────────────
function compareByFilename(a, b) {
  const nameA = (a?.name || '').trim();
  const nameB = (b?.name || '').trim();
  return nameA.localeCompare(nameB, 'zh-CN', { numeric: true, sensitivity: 'base' });
}

function renderMpImagesGallery() {
  if (!mpImagesGrid || !mpImagesCountBadge) return;
  mpImagesCountBadge.textContent = `${currentMpImages.length} / 20 张`;

  if (currentMpImages.length === 0) {
    mpImagesLoaded.classList.add('hidden');
    mpImagesDropIdle.classList.remove('hidden');
    mpImagesGrid.innerHTML = '';
    return;
  }

  mpImagesDropIdle.classList.add('hidden');
  mpImagesLoaded.classList.remove('hidden');
  mpImagesGrid.innerHTML = '';

  currentMpImages.forEach((img, idx) => {
    const card = document.createElement('div');
    card.className = 'mp-image-thumb-card';
    card.innerHTML = `
      <div class="mp-image-thumb-wrap">
        <img src="${img.dataUrl}" alt="${escapeHtml(img.name)}">
        <span class="mp-image-index">${idx + 1}</span>
      </div>
      <div class="mp-image-name" title="${escapeHtml(img.name)}">${escapeHtml(img.name)}</div>
      <div class="mp-image-actions">
        <button type="button" class="mp-img-btn" data-act="left" data-idx="${idx}" title="前移" ${idx === 0 ? 'disabled' : ''}>←</button>
        <button type="button" class="mp-img-btn" data-act="right" data-idx="${idx}" title="后移" ${idx === currentMpImages.length - 1 ? 'disabled' : ''}>→</button>
        <button type="button" class="mp-img-btn danger" data-act="del" data-idx="${idx}" title="移除">×</button>
      </div>
    `;
    mpImagesGrid.appendChild(card);
  });
}

async function addMpImageFiles(files, { autoSort = true } = {}) {
  const imageFiles = Array.from(files).filter(f => {
    const name = (f.name || '').toLowerCase();
    return (f.type && f.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
  });
  if (autoSort) imageFiles.sort(compareByFilename);
  if (imageFiles.length === 0) return;

  let added = 0;
  for (const file of imageFiles) {
    if (currentMpImages.length >= 20) {
      addConsoleLog('warn', '⚠️ 最多支持 20 张贴图（知乎上限 18 张），超出部分已忽略');
      break;
    }
    const dataUrl = await readFileAsDataURL(file);
    currentMpImages.push({
      name: file.name || `image_${currentMpImages.length + 1}.png`,
      type: file.type || 'image/png',
      size: file.size,
      dataUrl
    });
    added++;
  }
  if (added > 0) {
    if (autoSort) currentMpImages.sort(compareByFilename);
    renderMpImagesGallery();
    const orderPreview = currentMpImages.map(x => x.name).slice(0, 6).join(' → ');
    const more = currentMpImages.length > 6 ? ` 等 ${currentMpImages.length} 张` : '';
    addConsoleLog('info', `🖼️ 已添加 ${added} 张贴图并按文件名自动排序: ${orderPreview}${more}`);
  }
}

if (mpImagesDropzone && mpImagesFileInput) {
  mpImagesDropzone.addEventListener('click', (e) => {
    if (e.target.closest('.mp-image-thumb-card') || e.target.closest('.file-card-actions')) return;
    mpImagesFileInput.click();
  });

  mpImagesFileInput.addEventListener('change', async (e) => {
    if (e.target.files.length > 0) {
      await addMpImageFiles(e.target.files);
      mpImagesFileInput.value = '';
    }
  });

  setupDragDrop(mpImagesDropzone, async (files) => {
    await addMpImageFiles(files);
  });

  mpImagesGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.mp-img-btn');
    if (!btn) return;
    e.stopPropagation();
    const act = btn.getAttribute('data-act');
    const idx = parseInt(btn.getAttribute('data-idx'), 10);
    if (Number.isNaN(idx) || idx < 0 || idx >= currentMpImages.length) return;

    if (act === 'del') {
      currentMpImages.splice(idx, 1);
    } else if (act === 'left' && idx > 0) {
      [currentMpImages[idx - 1], currentMpImages[idx]] = [currentMpImages[idx], currentMpImages[idx - 1]];
    } else if (act === 'right' && idx < currentMpImages.length - 1) {
      [currentMpImages[idx + 1], currentMpImages[idx]] = [currentMpImages[idx], currentMpImages[idx + 1]];
    }
    renderMpImagesGallery();
  });

  btnAddMoreMpImages?.addEventListener('click', (e) => {
    e.stopPropagation();
    mpImagesFileInput.click();
  });

  btnSortMpImages?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentMpImages.length <= 1) return;
    currentMpImages.sort(compareByFilename);
    renderMpImagesGallery();
    addConsoleLog('info', `🔤 已按文件名重新排序: ${currentMpImages.map(x => x.name).join(' → ')}`);
  });

  btnClearMpImages?.addEventListener('click', (e) => {
    e.stopPropagation();
    currentMpImages = [];
    mpImagesFileInput.value = '';
    renderMpImagesGallery();
    addConsoleLog('info', '已清空贴图图片列表');
  });
}

// ── Mode-Aware Smart Clipboard Paste (Cmd + V Anywhere) ───────────────────────
window.addEventListener('paste', async (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && (!e.clipboardData.files || e.clipboardData.files.length === 0)) {
    return;
  }

  if (e.clipboardData && e.clipboardData.files.length > 0) {
    const imageFiles = Array.from(e.clipboardData.files).filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    if (activeMode === 'image') {
      const renamed = imageFiles.map((f, i) => {
        const isGeneric = !f.name || /^image\.(png|jpe?g|webp)$/i.test(f.name);
        if (!isGeneric) return f;
        const seq = String(currentMpImages.length + i + 1).padStart(2, '0');
        return new File([f], `paste_${seq}.png`, { type: f.type || 'image/png' });
      });
      await addMpImageFiles(renamed, { autoSort: false });
      return;
    }

    // Video tab: auto portrait/landscape cover detection
    const file = imageFiles[0];
    const dataUrl = await readFileAsDataURL(file);
    const dims = await getImageDimensions(dataUrl);
    if (dims.height >= dims.width) {
      await setVerticalCover(file);
      addConsoleLog('success', `🖼️ 截屏自动识别为竖版 (${dims.width}×${dims.height})，已填入【竖版封面】！`);
    } else {
      await setHorizontalCover(file);
      addConsoleLog('success', `🖼️ 截屏自动识别为横版 (${dims.width}×${dims.height})，已填入【横版封面】！`);
    }
  }
});

// ── Mode-Aware Global Window Drag & Drop ──────────────────────────────────────
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', async (e) => {
  if (e.target.closest('.big-dropzone') || e.target.closest('.compact-md-dropbar')) return;

  e.preventDefault();
  if (!e.dataTransfer || e.dataTransfer.files.length === 0) return;

  const files = Array.from(e.dataTransfer.files);
  const mdFiles = files.filter(f => /\.(md|markdown|txt)$/i.test(f.name || ''));
  const imgFiles = files.filter(f => (f.type && f.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name || ''));
  const vidFiles = files.filter(f => (f.type && f.type.startsWith('video/')) || /\.(mp4|mov|mkv)$/i.test(f.name || ''));

  if (activeMode === 'image') {
    if (mdFiles.length > 0) await setImageMarkdownFile(mdFiles[0]);
    if (imgFiles.length > 0) await addMpImageFiles(imgFiles);
    if (vidFiles.length > 0) {
      addConsoleLog('warn', 'ℹ️ 当前在「图文贴图」标签页，拖入视频请先切换到「🎬 视频投稿」标签页');
    }
    return;
  }

  // Video tab
  if (mdFiles.length > 0) await setVideoMarkdownFile(mdFiles[0]);
  if (vidFiles.length > 0) await setVideoFile(vidFiles[0]);
  for (const file of imgFiles) {
    const dataUrl = await readFileAsDataURL(file);
    const dims = await getImageDimensions(dataUrl);
    if (dims.height >= dims.width) {
      await setVerticalCover(file);
    } else {
      await setHorizontalCover(file);
    }
  }
});

// ── Platform Tabs Status ──────────────────────────────────────────────────────
async function refreshPlatformStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'GET_STATUS' });
    if (response?.success && response.status) {
      platformTabsStatus = response.status;
      for (const [key, plat] of Object.entries(platformTabsStatus)) {
        const statusEl = document.getElementById(`status_${key}`);
        if (!statusEl) continue;
        const dot = statusEl.querySelector('.status-indicator');
        const label = statusEl.querySelector('.status-label');

        if (plat.tab) {
          dot.className = 'status-indicator online';
          if (key === 'wechat_mp' && plat.tab.isBackendOnly) {
            label.textContent = '已登录后台 (将自动开贴图页)';
          } else if (key === 'wechat_mp' && plat.tab.isPublish) {
            label.textContent = `已打开贴图页 (#${plat.tab.id})`;
          } else {
            label.textContent = `已打开 (标签页 #${plat.tab.id})`;
          }
          label.title = plat.tab.title || plat.tab.url;
        } else {
          dot.className = 'status-indicator offline';
          label.textContent = '未检测到后台';
          label.title = '未找到打开的对应后台标签页';
        }
      }
    }
  } catch (err) {
    console.warn('Failed to refresh platform tabs:', err);
  }
}

document.querySelectorAll('.btn-open-tab').forEach(btn => {
  btn.addEventListener('click', async (e) => {
    const platId = e.currentTarget.getAttribute('data-plat');
    if (platId) {
      addConsoleLog('info', `🌐 正在打开/激活 ${platId} 后台...`);
      await chrome.runtime.sendMessage({ action: 'OPEN_TAB', platformId: platId });
      await refreshPlatformStatus();
    }
  });
});

document.querySelectorAll('.btn-single-sync').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const platId = e.currentTarget.getAttribute('data-plat');
    if (platId) runSubmit([platId]);
  });
});

document.querySelectorAll('.btn-cover-horizontal').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const platId = e.currentTarget.getAttribute('data-plat');
    if (platId) runSubmit([platId], { coverOnly: true, forceOrientation: 'horizontal' });
  });
});

document.querySelectorAll('.btn-cover-vertical').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const platId = e.currentTarget.getAttribute('data-plat');
    if (platId) runSubmit([platId], { coverOnly: true, forceOrientation: 'vertical' });
  });
});

document.querySelectorAll('.btn-cover-only').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const platId = e.currentTarget.getAttribute('data-plat');
    if (platId) runSubmit([platId], { coverOnly: true });
  });
});

const btnReloadExt = document.getElementById('btnReloadExt');
if (btnReloadExt) {
  btnReloadExt.addEventListener('click', async () => {
    addConsoleLog('info', '⚡ 正在重载插件 Service Worker 与全部适配器...');
    try {
      await chrome.runtime.sendMessage({ action: 'RELOAD_EXTENSION' });
    } catch (e) {}
    setTimeout(() => {
      window.location.reload();
    }, 400);
  });
}

// ── Console Log Utilities ─────────────────────────────────────────────────────
function clearConsoleLogs() {
  logListEl.innerHTML = '';
}

function addConsoleLog(type, message) {
  const placeholder = logListEl.querySelector('.log-placeholder');
  if (placeholder) placeholder.remove();

  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${time}] ${message}`;
  logListEl.appendChild(entry);
  logListEl.scrollTop = logListEl.scrollHeight;
}

btnClearLogs.addEventListener('click', () => {
  clearConsoleLogs();
  logListEl.innerHTML = `
    <div class="log-placeholder">
      <div class="placeholder-icon">☕</div>
      <div>日志已清空</div>
    </div>
  `;
});

// ── Submit & Execute Flow (Mode-Scoped) ───────────────────────────────────────
async function runSubmit(targetPlatforms = null, options = {}) {
  await refreshPlatformStatus();

  const isCoverOnly = !!options.coverOnly;

  // Determine whether this submit targets image platforms or video platforms
  const runMode = targetPlatforms
    ? (IMAGE_PLATFORMS.includes(targetPlatforms[0]) ? 'image' : 'video')
    : activeMode;

  const title = (runMode === 'image' ? imgFieldTitleEl.value : fieldTitleEl.value).trim();
  const description = (runMode === 'image' ? imgFieldDescEl.value : fieldDescEl.value).trim();
  const tags = parseTagsString(runMode === 'image' ? imgFieldTagsEl.value : fieldTagsEl.value);

  if (!isCoverOnly && !title && !description) {
    alert(runMode === 'image' ? '请先输入贴图标题或正文内容！' : '请先输入或粘贴视频标题/描述！');
    return;
  }

  if (isCoverOnly) {
    if (runMode === 'image' && currentMpImages.length === 0) {
      alert('请先在左侧「贴图图片」区域上传图片！');
      return;
    }
    if (runMode === 'video' && !currentCoverVertical && !currentCoverHorizontal) {
      alert('请先在左侧上传或通过 Cmd+V 粘贴封面图片！');
      return;
    }
  }

  const candidateList = runMode === 'image' ? IMAGE_PLATFORMS : VIDEO_PLATFORMS;
  const platforms = targetPlatforms || candidateList.filter(key => {
    const chk = document.getElementById(`chk_${key}`);
    return chk && chk.checked;
  });

  if (platforms.length === 0) {
    addConsoleLog('warn', '未选中任何平台进行填入。');
    logSummaryBadge.textContent = '未选平台';
    return;
  }

  btnSubmitAll.disabled = true;
  heroBtnTitle.textContent = isCoverOnly ? '正在补传图片/封面中...' : '正在同步填入中...';
  logSummaryBadge.textContent = '执行中';
  logSummaryBadge.className = 'badge badge-running';

  addConsoleLog('info', isCoverOnly
    ? `🖼️ 开始向 ${platforms.length} 个目标平台补传图片/封面...`
    : `${runMode === 'image' ? '🖼️' : '🚀'} 开始向 ${platforms.length} 个${runMode === 'image' ? '贴图' : '视频'}平台同步内容...`);

  let successCount = 0;
  const autoOpen = chkAutoOpenTab.checked;

  for (const platId of platforms) {
    const platInfo = platformTabsStatus[platId] || {};
    const platName = platInfo.name || platId;
    let tabId = platInfo.tab?.id;

    addConsoleLog('info', isCoverOnly
      ? `🖼️ 正在向 [${platName}] 补传图片...`
      : `👉 正在处理 [${platName}]...`);

    if (!tabId) {
      if (autoOpen) {
        addConsoleLog('info', `[${platName}] 后台未打开，正在新建标签页并等待就绪...`);
        try {
          const openRes = await chrome.runtime.sendMessage({ action: 'OPEN_TAB', platformId: platId });
          tabId = openRes?.tabId;
          await new Promise(r => setTimeout(r, 2000));
        } catch (e) {
          addConsoleLog('error', `[${platName}] 打开标签页失败: ${e.message}`);
          continue;
        }
      } else {
        addConsoleLog('warn', `⚠️ [${platName}] 后台未打开且未开启自动新建，跳过`);
        continue;
      }
    }

    let payload;
    if (IMAGE_PLATFORMS.includes(platId)) {
      payload = {
        title,
        description,
        tags,
        coverOnly: isCoverOnly,
        preferredOrientation: 'auto',
        mpImages: currentMpImages.map(img => ({
          name: img.name,
          type: img.type,
          dataUrl: img.dataUrl
        }))
      };
    } else {
      const coverChoiceEl = document.getElementById(`coverType_${platId}`);
      const coverChoice = coverChoiceEl ? coverChoiceEl.value : 'auto';

      let preferredOrientation = options.forceOrientation || coverChoice || 'auto';
      let coverForPlat = null;

      if (preferredOrientation === 'horizontal') {
        coverForPlat = currentCoverHorizontal || currentCoverVertical;
      } else if (preferredOrientation === 'vertical') {
        coverForPlat = currentCoverVertical || currentCoverHorizontal;
      } else {
        if (platId === 'bilibili') {
          coverForPlat = currentCoverHorizontal || currentCoverVertical;
          preferredOrientation = 'horizontal';
        } else {
          coverForPlat = currentCoverHorizontal || currentCoverVertical;
        }
      }

      payload = {
        title,
        description,
        tags,
        coverOnly: isCoverOnly,
        preferredOrientation,
        videoFile: (currentVideoFile && !isCoverOnly) ? {
          name: currentVideoFile.name,
          type: currentVideoFile.type,
          dataUrl: currentVideoFile.dataUrl
        } : null,
        coverFile: coverForPlat ? {
          name: coverForPlat.name,
          type: coverForPlat.type,
          dataUrl: coverForPlat.dataUrl
        } : null,
        coverVertical: currentCoverVertical ? {
          name: currentCoverVertical.name,
          type: currentCoverVertical.type,
          dataUrl: currentCoverVertical.dataUrl
        } : null,
        coverHorizontal: currentCoverHorizontal ? {
          name: currentCoverHorizontal.name,
          type: currentCoverHorizontal.type,
          dataUrl: currentCoverHorizontal.dataUrl
        } : null
      };
    }

    try {
      const fillRes = await chrome.runtime.sendMessage({
        action: 'FILL_PLATFORM',
        platformId: platId,
        tabId: tabId || null,
        payload
      });

      if (fillRes?.success && fillRes.result) {
        const { logs, warnings } = fillRes.result;
        (logs || []).forEach(msg => addConsoleLog('success', `[${platName}] ${msg}`));
        (warnings || []).forEach(msg => addConsoleLog('warn', `[${platName}] ${msg}`));
        if (logs && logs.length > 0) successCount++;
      } else {
        const errMsg = fillRes?.result?.warnings?.join('; ') || fillRes?.error || '页面未响应';
        addConsoleLog('error', `❌ [${platName}] 填写反馈: ${errMsg}`);
      }
    } catch (err) {
      addConsoleLog('error', `❌ [${platName}] 发生异常: ${err.message}`);
    }
  }

  btnSubmitAll.disabled = false;
  updateHeroButtonIdle();
  logSummaryBadge.textContent = `成功 ${successCount}/${platforms.length}`;
  logSummaryBadge.className = 'badge badge-success';

  addConsoleLog('success', '🎉 填表任务执行完毕！请切换到各平台标签页核对，最后由您手动点击发布提交。');
  refreshPlatformStatus();
}

btnSubmitAll.addEventListener('click', () => runSubmit());

// ── Demo Templates & Scoped Clear ─────────────────────────────────────────────
const DEMO_MARKDOWN = `标题

AI 从两篇PDF开始完成一篇实证研究

# 描述

两篇读过、觉得有意思的论文，怎样变成自己研究的起点？

从种子文献中寻找启发，围绕初步想法检索核实，再写引言、分析数据、合稿和审阅。这期视频把五个步骤接起来，并展示通过研飞 Clipper 在知网、万方和 Web of Science 检索的真实页面，让找到的文献、讨论的思路和写下的草稿能持续接着用。

# 话题标签
AI科研, 实证研究, 种子文献, 文献检索, 文献管理, 论文写作, 研飞, ivySCI, MCP, 科研工作流`;

btnLoadDemo.addEventListener('click', () => {
  if (activeMode === 'image') {
    imgRawMarkdownEl.value = DEMO_MARKDOWN;
    handleImageMarkdownInput();
    addConsoleLog('info', '已向「图文贴图」工作台载入示例文案');
  } else {
    rawMarkdownEl.value = DEMO_MARKDOWN;
    handleVideoMarkdownInput();
    addConsoleLog('info', '已向「视频投稿」工作台载入示例文案');
  }
});

btnClearAll.addEventListener('click', () => {
  const modeLabel = activeMode === 'image' ? '图文贴图' : '视频投稿';
  if (!confirm(`确定要清空当前「${modeLabel}」标签页已填写的内容和素材吗？`)) return;

  if (activeMode === 'image') {
    imgRawMarkdownEl.value = '';
    imgFieldTitleEl.value = '';
    imgFieldDescEl.value = '';
    imgFieldTagsEl.value = '';
    updateImageFieldCounters();

    imgMdLoadedBadge?.classList.add('hidden');
    if (imgMdFileName) {
      imgMdFileName.textContent = '';
      imgMdFileName.classList.add('hidden');
    }

    currentMpImages = [];
    if (mpImagesFileInput) mpImagesFileInput.value = '';
    renderMpImagesGallery();

    chrome.storage.local.remove(['draft_image']);
    addConsoleLog('info', '「图文贴图」工作台已清空重置');
  } else {
    rawMarkdownEl.value = '';
    fieldTitleEl.value = '';
    fieldDescEl.value = '';
    fieldTagsEl.value = '';
    updateVideoFieldCounters();

    mdFileInput.value = '';
    mdLoaded.classList.add('hidden');
    mdDropIdle.classList.remove('hidden');

    currentVideoFile = null;
    videoFileInput.value = '';
    videoLoaded.classList.add('hidden');
    videoDropIdle.classList.remove('hidden');

    currentCoverVertical = null;
    coverVerticalFileInput.value = '';
    coverVerticalLoaded.classList.add('hidden');
    coverVerticalDropIdle.classList.remove('hidden');

    currentCoverHorizontal = null;
    coverHorizontalFileInput.value = '';
    coverHorizontalLoaded.classList.add('hidden');
    coverHorizontalDropIdle.classList.remove('hidden');

    chrome.storage.local.remove(['draft_video', 'draft']);
    addConsoleLog('info', '「视频投稿」工作台已清空重置');
  }
});

// ── Independent Draft Persistence per Tab ─────────────────────────────────────
async function saveDraftVideo() {
  await chrome.storage.local.set({
    draft_video: {
      rawMarkdown: rawMarkdownEl.value,
      title: fieldTitleEl.value,
      description: fieldDescEl.value,
      tags: fieldTagsEl.value
    }
  });
}

async function saveDraftImage() {
  await chrome.storage.local.set({
    draft_image: {
      rawMarkdown: imgRawMarkdownEl.value,
      title: imgFieldTitleEl.value,
      description: imgFieldDescEl.value,
      tags: imgFieldTagsEl.value
    }
  });
}

async function loadDrafts() {
  const stored = await chrome.storage.local.get(['activeMode', 'draft_video', 'draft_image', 'draft']);

  const videoDraft = stored.draft_video || stored.draft;
  if (videoDraft && (videoDraft.rawMarkdown || videoDraft.title || videoDraft.description)) {
    rawMarkdownEl.value = videoDraft.rawMarkdown || '';
    fieldTitleEl.value = videoDraft.title || '';
    fieldDescEl.value = videoDraft.description || '';
    fieldTagsEl.value = videoDraft.tags || '';
    updateVideoFieldCounters();
  } else {
    rawMarkdownEl.value = DEMO_MARKDOWN;
    handleVideoMarkdownInput();
  }

  const imageDraft = stored.draft_image;
  if (imageDraft && (imageDraft.rawMarkdown || imageDraft.title || imageDraft.description || imageDraft.tags)) {
    imgRawMarkdownEl.value = imageDraft.rawMarkdown || '';
    imgFieldTitleEl.value = imageDraft.title || '';
    imgFieldDescEl.value = imageDraft.description || '';
    imgFieldTagsEl.value = imageDraft.tags || '';
  }
  updateImageFieldCounters();

  if (stored.activeMode === 'image' || stored.activeMode === 'video') {
    setActiveMode(stored.activeMode, { persist: false });
  } else {
    setActiveMode('video', { persist: false });
  }
}

// Event Listeners
rawMarkdownEl.addEventListener('input', handleVideoMarkdownInput);
fieldTitleEl.addEventListener('input', updateVideoFieldCounters);
fieldDescEl.addEventListener('input', updateVideoFieldCounters);
fieldTagsEl.addEventListener('input', updateVideoFieldCounters);

imgRawMarkdownEl.addEventListener('input', handleImageMarkdownInput);
imgFieldTitleEl.addEventListener('input', updateImageFieldCounters);
imgFieldDescEl.addEventListener('input', updateImageFieldCounters);
imgFieldTagsEl.addEventListener('input', updateImageFieldCounters);

btnRefreshStatus.addEventListener('click', refreshPlatformStatus);

// Init
(async () => {
  await loadDrafts();
  await refreshPlatformStatus();
})();
