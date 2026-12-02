/**
 * vsubmitter - Service Worker Background Script (v1.3.0)
 * Manifest V3 compliant, handles tab querying, URL validation, and cross-frame script injection.
 */

const PLATFORMS = {
  xiaohongshu: {
    id: 'xiaohongshu',
    name: '小红书',
    domainKeyword: 'creator.xiaohongshu.com',
    publishKeywords: ['/publish'],
    defaultUrl: 'https://creator.xiaohongshu.com/publish/publish?target=video'
  },
  douyin: {
    id: 'douyin',
    name: '抖音',
    domainKeyword: 'creator.douyin.com',
    publishKeywords: ['/creator-micro/content'],
    defaultUrl: 'https://creator.douyin.com/creator-micro/content/upload'
  },
  wechat_channels: {
    id: 'wechat_channels',
    name: '微信视频号',
    domainKeyword: 'channels.weixin.qq.com',
    publishKeywords: ['/post/create', '/post/'],
    defaultUrl: 'https://channels.weixin.qq.com/platform/post/create'
  },
  bilibili: {
    id: 'bilibili',
    name: '哔哩哔哩',
    domainKeyword: 'member.bilibili.com',
    publishKeywords: ['/platform/upload/video'],
    defaultUrl: 'https://member.bilibili.com/platform/upload/video/frame'
  },
  wechat_mp: {
    id: 'wechat_mp',
    name: '微信公众号（贴图）',
    domainKeyword: 'mp.weixin.qq.com',
    publishKeywords: ['createType=8'],
    defaultUrl: 'https://mp.weixin.qq.com/'
  },
  zhihu: {
    id: 'zhihu',
    name: '知乎（想法贴图）',
    domainKeyword: 'zhihu.com',
    publishKeywords: ['/organization', '/creator', '/pin'],
    defaultUrl: 'https://www.zhihu.com/organization/question/hot'
  }
};

/**
 * Extract logged-in session token from any open mp.weixin.qq.com backend tab
 */
function extractWechatMpToken(tabs) {
  for (const t of tabs) {
    const u = t.url || '';
    if (!u.includes('mp.weixin.qq.com/cgi-bin/')) continue;
    const m = u.match(/[?&]token=([^&#]+)/);
    if (m && m[1]) return m[1];
  }
  return null;
}

function buildWechatMpImageUrl(token) {
  if (!token) return 'https://mp.weixin.qq.com/';
  return `https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2&action=edit&isNew=1&type=77&createType=8&token=${encodeURIComponent(token)}&lang=zh_CN`;
}

function isWechatMpImagePublishUrl(url) {
  const u = url || '';
  return u.includes('mp.weixin.qq.com/cgi-bin/appmsg') && u.includes('createType=8');
}

/**
 * Click extension icon in toolbar -> open or focus full dashboard tab
 */
chrome.action.onClicked.addListener(async () => {
  const dashboardUrl = chrome.runtime.getURL('dashboard/index.html');
  const tabs = await chrome.tabs.query({});
  const found = tabs.find(t => t.url && t.url.startsWith(dashboardUrl));
  if (found) {
    await chrome.tabs.update(found.id, { active: true });
    if (found.windowId) {
      await chrome.windows.update(found.windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ url: dashboardUrl });
  }
});

/**
 * Find active or opened tabs for all platforms (prioritizing true publish pages)
 */
async function getPlatformTabs() {
  const tabs = await chrome.tabs.query({});
  const result = {};

  for (const [key, plat] of Object.entries(PLATFORMS)) {
    result[key] = {
      ...plat,
      tab: null
    };
  }

  for (const [key, plat] of Object.entries(PLATFORMS)) {
    // Special detection for WeChat Official Account (贴图) to avoid matching /s/ public articles
    if (key === 'wechat_mp') {
      const picTabs = tabs.filter(t => isWechatMpImagePublishUrl(t.url));
      if (picTabs.length > 0) {
        const activePic = picTabs.find(t => t.active) || picTabs[0];
        result[key].tab = {
          id: activePic.id,
          title: activePic.title,
          url: activePic.url,
          isPublish: true
        };
        continue;
      }

      const backendTabs = tabs.filter(t => (t.url || '').includes('mp.weixin.qq.com/cgi-bin/'));
      if (backendTabs.length > 0) {
        const activeBg = backendTabs.find(t => t.active) || backendTabs[0];
        result[key].tab = {
          id: activeBg.id,
          title: activeBg.title,
          url: activeBg.url,
          isPublish: false,
          isBackendOnly: true
        };
      }
      continue;
    }

    // 1. First priority: tabs that are on the actual publish URL AND matching platform domain
    const publishTabs = tabs.filter(t => {
      const u = t.url || '';
      if (plat.domainKeyword && !u.includes(plat.domainKeyword)) return false;
      return plat.publishKeywords.some(kw => u.includes(kw));
    });

    if (publishTabs.length > 0) {
      const activePub = publishTabs.find(t => t.active) || publishTabs[0];
      result[key].tab = { id: activePub.id, title: activePub.title, url: activePub.url };
      continue;
    }

    // 2. Second priority: any tab matching the domain
    const domainMatch = tabs.find(t => {
      const u = t.url || '';
      return plat.domainKeyword ? u.includes(plat.domainKeyword) : false;
    });

    if (domainMatch) {
      result[key].tab = { id: domainMatch.id, title: domainMatch.title, url: domainMatch.url };
    }
  }

  return result;
}

/**
 * Wait for a tab to finish loading
 */
function waitForTabReady(tabId, timeout = 12000) {
  return new Promise((resolve) => {
    const listener = (tid, changeInfo) => {
      if (tid === tabId && changeInfo.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
    setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }, timeout);
  });
}

/**
 * Open platform tab if not open, or activate & redirect existing tab to publish page
 */
async function ensurePlatformTab(platformId) {
  const plat = PLATFORMS[platformId];
  if (!plat) throw new Error(`Unknown platform: ${platformId}`);

  // Special flow for WeChat Official Account (贴图):
  // Preserve the user's home backend tab and open a new createType=8 tab using its session token.
  if (platformId === 'wechat_mp') {
    const allTabs = await chrome.tabs.query({});
    const existingPicTab = allTabs.find(t => isWechatMpImagePublishUrl(t.url));
    if (existingPicTab) {
      await chrome.tabs.update(existingPicTab.id, { active: true });
      if (existingPicTab.windowId) {
        await chrome.windows.update(existingPicTab.windowId, { focused: true });
      }
      return existingPicTab.id;
    }

    const token = extractWechatMpToken(allTabs);
    if (token) {
      const newTab = await chrome.tabs.create({ url: buildWechatMpImageUrl(token), active: true });
      await waitForTabReady(newTab.id);
      return newTab.id;
    }

    // No logged-in MP tab yet -> open mp.weixin.qq.com; if cookie auto-redirects with token, jump directly to 贴图
    const loginTab = await chrome.tabs.create({ url: 'https://mp.weixin.qq.com/', active: true });
    await waitForTabReady(loginTab.id);
    await new Promise(r => setTimeout(r, 1000));
    try {
      const refreshed = await chrome.tabs.get(loginTab.id);
      const m = (refreshed.url || '').match(/[?&]token=([^&#]+)/);
      if (m && m[1]) {
        await chrome.tabs.update(loginTab.id, { url: buildWechatMpImageUrl(m[1]), active: true });
        await waitForTabReady(loginTab.id);
      }
    } catch (e) {}
    return loginTab.id;
  }

  const status = await getPlatformTabs();
  const existingTab = status[platformId]?.tab;

  if (existingTab) {
    const isPublish = plat.publishKeywords.some(kw => (existingTab.url || '').includes(kw));
    if (!isPublish) {
      // Auto redirect to publish page
      await chrome.tabs.update(existingTab.id, { url: plat.defaultUrl, active: true });
      await waitForTabReady(existingTab.id);
    } else {
      await chrome.tabs.update(existingTab.id, { active: true });
    }
    return existingTab.id;
  }

  // Open new tab (activate immediately for wujie micro-frontend on wechat_channels so Chrome does not throttle sub-app mount)
  const shouldActivate = platformId === 'wechat_channels';
  const newTab = await chrome.tabs.create({ url: plat.defaultUrl, active: shouldActivate });
  await waitForTabReady(newTab.id);
  return newTab.id;
}

/**
 * Execute fill script on tab (injecting into main frame + all child iframes)
 */
async function executeFill(tabId, platformId, payload) {
  const plat = PLATFORMS[platformId];
  try {
    // If the current tab URL is not on the publish page, navigate it first
    let tab = await chrome.tabs.get(tabId);
    if (platformId === 'wechat_mp') {
      if (!isWechatMpImagePublishUrl(tab?.url)) {
        tabId = await ensurePlatformTab('wechat_mp');
        tab = await chrome.tabs.get(tabId);
      }
      if (!isWechatMpImagePublishUrl(tab?.url)) {
        return {
          success: false,
          logs: [],
          warnings: ['⚠️ 尚未进入微信公众号「贴图」发布页，请先在打开的 mp.weixin.qq.com 标签页扫码登录后台后重试']
        };
      }
    } else if (tab && plat && !plat.publishKeywords.some(kw => (tab.url || '').includes(kw))) {
      await chrome.tabs.update(tabId, { url: plat.defaultUrl });
      await waitForTabReady(tabId);
    }

    // Bring the tab to front: background tabs throttle CSS transitions/rAF,
    // which leaves dialogs stuck in "fade-leave" and breaks popover/dialog flows.
    try {
      const t = await chrome.tabs.update(tabId, { active: true });
      if (t?.windowId) await chrome.windows.update(t.windowId, { focused: true });
      await new Promise(r => setTimeout(r, 500));
    } catch (e) {}

    // Determine target frame:
    // Bilibili uses an embedded iframe for uploads; WeChat Channels, Xiaohongshu, and Douyin are in the main top-level frame.
    const isBili = platformId === 'bilibili';
    const scriptTarget = isBili ? { tabId, allFrames: true } : { tabId };

    // 1. Inject dom helpers & platform adapter
    await chrome.scripting.executeScript({
      target: scriptTarget,
      files: ['scripts/dom-helpers.js', `scripts/adapters/${platformId}.js`]
    });

    // 2. Invoke adapter runner
    const results = await chrome.scripting.executeScript({
      target: scriptTarget,
      func: async (pid, data) => {
        try {
          const adapter = window.__vsubmitter_adapters?.[pid];
          if (!adapter) {
            return { success: false, logs: [], warnings: [`未在当前frame找到适配器: ${pid}`] };
          }
          return await adapter.run(data);
        } catch (err) {
          return { success: false, logs: [], warnings: [`适配器执行异常: ${err.message || err}`] };
        }
      },
      args: [platformId, payload]
    });

    // 3. Merge logs and warnings across frames
    const allLogs = [];
    const allWarnings = [];
    let hasSuccess = false;

    for (const r of results) {
      if (r.result?.logs?.length > 0) {
        hasSuccess = true;
        allLogs.push(...r.result.logs);
        // Only include warnings from the frame that actually ran
        if (r.result.warnings) {
          allWarnings.push(...r.result.warnings);
        }
      }
    }

    // If no frame succeeded, collect warnings from all frames that had adapters
    if (!hasSuccess) {
      for (const r of results) {
        if (r.result?.warnings?.length > 0) {
          const meaningful = r.result.warnings.filter(w => !w.includes('未在当前frame找到适配器'));
          allWarnings.push(...meaningful);
        }
      }
    }

    const uniqueWarnings = Array.from(new Set(allWarnings));

    if (hasSuccess || allLogs.length > 0) {
      return { success: true, logs: allLogs, warnings: uniqueWarnings };
    }

    // If no progress was made in any frame
    return {
      success: false,
      logs: allLogs,
      warnings: uniqueWarnings.length > 0 ? uniqueWarnings : ['未能定位到发布表单元素，请确认页面是否已打开且处于视频发布页']
    };
  } catch (err) {
    return {
      success: false,
      logs: [],
      warnings: [`执行注入失败: ${err.message || err}`]
    };
  }
}

// Message Listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.action === 'GET_STATUS') {
        const status = await getPlatformTabs();
        sendResponse({ success: true, status });
      } else if (message.action === 'OPEN_TAB') {
        const tabId = await ensurePlatformTab(message.platformId);
        sendResponse({ success: true, tabId });
      } else if (message.action === 'FILL_PLATFORM') {
        let tabId = message.tabId;
        if (!tabId) {
          tabId = await ensurePlatformTab(message.platformId);
        }
        const result = await executeFill(tabId, message.platformId, message.payload);
        sendResponse({ success: true, result });
      } else if (message.action === 'RELOAD_EXTENSION') {
        chrome.runtime.reload();
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  })();
  return true; // Keep channel open for async response
});
