/**
 * vsubmitter Adapter: 知乎（想法贴图模式）(Zhihu Pin / 写想法)
 * Supported URLs: www.zhihu.com/organization/*, www.zhihu.com/creator*, www.zhihu.com/pin*
 *
 * 页面结构要点（实测验证）：
 * - 入口按钮：a.CreateContent-item / .CreateContent-item（文字「写想法」），点击弹出 .WritePinV2-Form 弹窗
 * - 标题：.WritePinV2-Form textarea[name="title"]
 * - 正文：.WritePinV2-Form .public-DraftEditor-content[contenteditable="true"]（Draft.js，支持 paste 多行换行）
 * - 话题：输入 #tag 弹出 .TopicSuggestion-Popover，点击 .TopicSuggestion-TopicItem 激活为 <a class="zed-topic">
 * - 上传图片：点击工具栏 svg.ZDI--Image24 按钮弹出「上传图片」二级弹窗，向其 input[type="file"] 逐张按序注入，
 *   待全部图片完成上传（无 blob: 预览）后自动点击「插入图片」（知乎上限 18 张）
 */

window.__vsubmitter_adapters = window.__vsubmitter_adapters || {};

window.__vsubmitter_adapters.zhihu = {
  name: '知乎（想法贴图）',
  platformId: 'zhihu',

  isVisible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  },

  findPinForm() {
    const form = document.querySelector('.WritePinV2-Form');
    return form && this.isVisible(form) ? form : null;
  },

  findWritePinTrigger() {
    const direct = Array.from(document.querySelectorAll('a.CreateContent-item, .CreateContent-item')).find(el => {
      return this.isVisible(el) && (el.innerText || '').trim().includes('写想法');
    });
    if (direct) return direct;

    return Array.from(document.querySelectorAll('a, button, div')).find(el => {
      if (!this.isVisible(el) || el.children.length > 2) return false;
      const t = (el.innerText || '').trim();
      return t === '写想法' || t === '发想法';
    }) || null;
  },

  findTitleInput(form) {
    return form.querySelector('textarea[name="title"]') ||
           form.querySelector('.TitleArea textarea') ||
           form.querySelector('textarea[placeholder*="标题"]');
  },

  findDescEditor(form) {
    return form.querySelector('.public-DraftEditor-content[contenteditable="true"]') ||
           form.querySelector('.EditorArea [contenteditable="true"]');
  },

  getInsertedImageCount(form) {
    return form.querySelectorAll('.ImageArea .DraggableTags-tag:not(.DraggableTags-undraggable)').length;
  },

  findUploadImageModal() {
    return Array.from(document.querySelectorAll('.Modal-content')).find(m => {
      if (!this.isVisible(m)) return false;
      const txt = m.innerText || '';
      return txt.includes('上传图片') && (txt.includes('本地图片上传') || txt.includes('插入图片'));
    }) || null;
  },

  findToolbarImageButton() {
    const modal = this.findPinForm()?.closest('.Modal-content') || document;
    const svg = modal.querySelector('svg.ZDI--Image24');
    if (svg) return svg.closest('button') || svg;
    const plusSvg = modal.querySelector('.ImageArea svg.ZDI--PlusFill16');
    if (plusSvg) return plusSvg.closest('.DraggableTags-tag-drag') || plusSvg;
    return null;
  },

  async setDraftJsText(editor, text) {
    const H = window.__vsubmitter_helpers;
    if (!editor) return false;

    editor.focus();
    await H.sleep(60);

    // 清空已有内容
    const current = (editor.innerText || '').replace(/\u200b/g, '').trim();
    if (current.length > 0) {
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(editor);
        sel.removeAllRanges();
        sel.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
        await H.sleep(60);
        document.execCommand('delete', false, null);
        await H.sleep(150);
      } catch (e) {}
    }

    if (!text) return true;

    editor.focus();
    await H.sleep(50);

    // 使用 ClipboardEvent('paste') 注入纯文本，Draft.js 原生保留段落换行
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      editor.dispatchEvent(new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true
      }));
      await H.sleep(300);
    } catch (e) {}

    const after = (editor.innerText || '').replace(/\u200b/g, '').trim();
    if (!after) {
      try {
        document.execCommand('insertText', false, text);
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        await H.sleep(200);
      } catch (e) {}
    }

    return true;
  },

  async insertZhihuHashtags(editor, tags) {
    const H = window.__vsubmitter_helpers;
    const cleanTags = (tags || []).map(t => t.replace(/^#/, '').replace(/#$/g, '').trim()).filter(Boolean).slice(0, 10);
    if (!editor || cleanTags.length === 0) return { total: 0, activated: 0 };

    editor.focus();
    H.moveCursorToEnd(editor);
    await H.sleep(80);

    const existing = (editor.innerText || '').replace(/\u200b/g, '').trim();
    if (existing.length > 0) {
      const dt = new DataTransfer();
      dt.setData('text/plain', '\n\n');
      editor.dispatchEvent(new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true
      }));
      await H.sleep(150);
      H.moveCursorToEnd(editor);
    }

    for (const tag of cleanTags) {
      editor.focus();
      H.moveCursorToEnd(editor);
      await H.sleep(60);

      try {
        document.execCommand('insertText', false, '#' + tag);
      } catch (e) {
        const dt = new DataTransfer();
        dt.setData('text/plain', '#' + tag);
        editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      }
      editor.dispatchEvent(new Event('input', { bubbles: true }));

      // 等待知乎 .TopicSuggestion-TopicItem 下拉浮窗出现并点击匹配项
      let picked = false;
      const startWait = Date.now();
      while (Date.now() - startWait < 750) {
        await H.sleep(100);
        const items = Array.from(document.querySelectorAll('.TopicSuggestion-TopicItem')).filter(el => this.isVisible(el));
        if (items.length > 0) {
          // 优先精确匹配 `#tag` 开头项，否则选相关项
          const target = items.find(el => {
            const txt = (el.innerText || '').trim();
            return txt.startsWith('#' + tag + ' ') || txt.startsWith('#' + tag + '\n') || txt === '#' + tag;
          }) || items.find(el => (el.innerText || '').toLowerCase().includes(tag.toLowerCase()));

          if (target) {
            target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
            target.click();
            picked = true;
            break;
          }
        }
      }

      if (!picked) {
        document.execCommand('insertText', false, ' ');
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await H.sleep(200);
    }

    // 清理可能残留的推荐弹窗焦点
    const activated = editor.querySelectorAll('a.zed-topic').length;
    return { total: cleanTags.length, activated };
  },

  resolveImages({ mpImages, coverFile, coverVertical, coverHorizontal, preferredOrientation }) {
    const dedupe = (list) => {
      const seen = new Set();
      const out = [];
      for (const item of list) {
        if (!item || !item.dataUrl) continue;
        const key = `${item.name}|${item.dataUrl.slice(0, 80)}|${item.dataUrl.length}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push(item);
        }
      }
      return out;
    };

    if (preferredOrientation === 'vertical') {
      return dedupe([coverVertical || coverFile || coverHorizontal]);
    }
    if (preferredOrientation === 'horizontal') {
      return dedupe([coverHorizontal || coverFile || coverVertical]);
    }
    if (preferredOrientation === 'both_covers') {
      return dedupe([coverVertical, coverHorizontal, coverFile]);
    }

    if (Array.isArray(mpImages) && mpImages.length > 0) {
      return dedupe(mpImages).slice(0, 18);
    }
    return dedupe([coverVertical || coverHorizontal || coverFile]);
  },

  async run({ title, description, tags, mpImages, coverFile, coverVertical, coverHorizontal, coverOnly, preferredOrientation }) {
    const H = window.__vsubmitter_helpers;
    const logs = [];
    const warnings = [];

    // 0. 检查或自动点击「写想法」打开编辑弹窗
    let form = this.findPinForm();
    if (!form) {
      const trigger = await H.waitForElement(() => this.findWritePinTrigger(), 6000, 300);
      if (trigger) {
        trigger.click();
        logs.push('👆 已自动点击「写想法」展开编辑弹窗');
        form = await H.waitForElement(() => this.findPinForm(), 6000, 250);
      }
    }

    if (!form) {
      warnings.push('⚠️ 未找到知乎「写想法」弹窗，请确认已登录知乎机构号/创作者后台并可见「写想法」按钮');
      return { success: false, logs, warnings };
    }

    await H.sleep(300);

    if (coverOnly) {
      logs.push('ℹ️ 当前为「仅追加图片」模式（跳过标题与正文；如需填图文请点「🚀 同步想法+贴图」）');
    }

    // 1. 标题
    if (!coverOnly) {
      const finalTitle = (title || '').trim();
      if (finalTitle) {
        const titleInput = this.findTitleInput(form);
        if (titleInput) {
          H.setInputValue(titleInput, finalTitle);
          logs.push(`📌 知乎想法标题已填入 (${finalTitle.length}字): ${finalTitle}`);
        } else {
          warnings.push('⚠️ 未找到知乎想法标题输入框');
        }
      }

      // 2. 正文 + #话题
      const descEditor = this.findDescEditor(form);
      if (descEditor) {
        const descText = (description || '').trim();
        if (descText) {
          await this.setDraftJsText(descEditor, descText);
          await H.sleep(200);
        }

        const cleanTags = (tags || []).map(t => t.replace(/^#/, '').trim()).filter(Boolean);
        if (cleanTags.length > 0) {
          const { total, activated } = await this.insertZhihuHashtags(descEditor, cleanTags);
          logs.push(`📝 正文与 ${total} 个话题已填入（已自动激活 ${activated} 个知乎话题标签）`);
        } else if (descText) {
          logs.push(`📝 知乎想法正文已填入 (${descText.length}字)`);
        }
      } else {
        warnings.push('⚠️ 未找到知乎想法正文编辑区');
      }
    }

    // 3. 图片上传（按文件名顺序逐张注入到「上传图片」二级弹窗，再点击「插入图片」）
    const imagesToUpload = this.resolveImages({
      mpImages,
      coverFile,
      coverVertical,
      coverHorizontal,
      preferredOrientation
    });

    if (imagesToUpload.length > 0) {
      const existingCount = this.getInsertedImageCount(form);

      if (existingCount > 0 && !coverOnly) {
        logs.push(`🖼️ 知乎想法已有 ${existingCount} 张图片，保留现有图片（如需继续追加请点「➕ 仅追加图片」）`);
      } else {
        const remainingSlots = Math.max(0, 18 - existingCount);
        const batch = imagesToUpload.slice(0, remainingSlots);
        if (imagesToUpload.length > remainingSlots) {
          warnings.push(`⚠️ 知乎想法最多支持 18 张图片，本次仅上传前 ${batch.length} 张`);
        }

        if (batch.length > 0) {
          let imgModal = this.findUploadImageModal();
          if (!imgModal) {
            const imgBtn = this.findToolbarImageButton();
            if (imgBtn) {
              imgBtn.click();
              imgModal = await H.waitForElement(() => this.findUploadImageModal(), 5000, 200);
            }
          }

          if (!imgModal) {
            warnings.push('⚠️ 未能打开知乎「上传图片」弹窗，请手动点击工具栏图片图标');
          } else {
            // 逐张按顺序注入，确保知乎弹窗内顺序严格保持 1 → 2 → 3 → 4 → 5
            const initialModalTags = imgModal.querySelectorAll('.DraggableTags-tag').length;
            let injectedCount = 0;

            for (let idx = 0; idx < batch.length; idx++) {
              const img = batch[idx];
              const expectedModalTags = initialModalTags + idx + 1;
              const fileInput = imgModal.querySelector('input[type="file"][accept*="image"], input[type="file"]');
              if (!fileInput) break;

              const ok = await H.injectFile(fileInput, img);
              if (ok) {
                injectedCount++;
                await H.waitForElement(() => {
                  const curModal = this.findUploadImageModal();
                  if (!curModal) return null;
                  return curModal.querySelectorAll('.DraggableTags-tag').length >= expectedModalTags ? true : null;
                }, 4000, 120);
                await H.sleep(150);
              }
            }

            if (injectedCount > 0) {
              const namesPreview = batch.length <= 5
                ? batch.map(f => f.name).join(' → ')
                : `${batch[0].name} → ... → ${batch[batch.length - 1].name}（共 ${batch.length} 张）`;
              logs.push(`🖼️ 已按序向知乎弹窗注入 ${injectedCount} 张图片: ${namesPreview}`);

              // 等待全部图片从 blob: 预览上传完成至知乎 CDN 且「插入图片」按钮可用（最多 25 秒）
              const expectedUploaded = initialModalTags + injectedCount;
              const startWait = Date.now();
              let insertBtn = null;
              while (Date.now() - startWait < 25000) {
                await H.sleep(400);
                const curModal = this.findUploadImageModal();
                if (!curModal) break;
                const modalText = curModal.innerText || '';
                const blobImgs = curModal.querySelectorAll('img[src^="blob:"]').length;
                const uploadedMatch = modalText.match(/已上传\s*(\d+)\s*张图片/);
                const uploadedNum = uploadedMatch ? parseInt(uploadedMatch[1], 10) : 0;
                const btn = Array.from(curModal.querySelectorAll('button')).find(b => {
                  const t = (b.innerText || '').trim();
                  return this.isVisible(b) && (t === '插入图片' || t.startsWith('插入图片')) && !b.disabled;
                });
                if (blobImgs === 0 && uploadedNum >= expectedUploaded && btn) {
                  insertBtn = btn;
                  break;
                }
              }

              // 点击「插入图片」按钮完成插入
              if (!insertBtn) {
                const curModal = this.findUploadImageModal();
                insertBtn = curModal
                  ? Array.from(curModal.querySelectorAll('button')).find(b => {
                      const t = (b.innerText || '').trim();
                      return this.isVisible(b) && (t === '插入图片' || t.startsWith('插入图片')) && !b.disabled;
                    })
                  : null;
              }

              if (insertBtn) {
                insertBtn.click();
                await H.waitForElement(() => {
                  return !this.findUploadImageModal() && this.getInsertedImageCount(form) > existingCount ? true : null;
                }, 6000, 250);
                const finalCount = this.getInsertedImageCount(form);
                logs.push(`✅ 已自动点击「插入图片」，知乎想法当前共 ${finalCount} 张图片`);
              } else {
                warnings.push('ℹ️ 图片已上传到知乎弹窗，请核对后手动点击「插入图片」');
              }
            } else {
              warnings.push('⚠️ 未在知乎「上传图片」弹窗中找到文件选择控件');
            }
          }
        }
      }
    } else if (coverOnly) {
      warnings.push('⚠️ 未上传贴图图片或封面图，无法补传图片');
    } else {
      warnings.push('ℹ️ 未选择贴图图片或封面图，可在左侧上传贴图/封面后再同步');
    }

    return { success: true, logs, warnings };
  }
};
