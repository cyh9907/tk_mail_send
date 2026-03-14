// TK达人邮箱捕获助手 - Content Script
(function () {
    if (window.__tk_capture_loaded__) return;
    window.__tk_capture_loaded__ = true;

    let capturedList = [];
    let panelMinimized = false;
    let isCapturing = false;  // 添加缺失的变量

    function init() {
        console.log('[TK捕获助手] 初始化中...');
        createFloatPanel();

        setTimeout(() => { injectCaptureButtons(); }, 1000);

        const observer = new MutationObserver(debounce(() => {
            injectCaptureButtons();
        }, 1200));

        observer.observe(document.body, { childList: true, subtree: true });

        chrome.runtime.onMessage.addListener((message) => {
            if (message.action === 'creatorCaptured') {
                onCreatorCaptured(message.data);
            }
        });

        console.log('[TK捕获助手] 初始化完成!');
    }

    function createFloatPanel() {
        if (document.querySelector('.tk-float-panel')) return;

        const panel = document.createElement('div');
        panel.className = 'tk-float-panel';
        panel.id = 'tk-float-panel';
        panel.innerHTML = `
      <div class="tk-panel-header" id="tk-panel-header">
        <div class="tk-panel-header-left">
          <span class="tk-panel-icon">📋</span>
          <span class="tk-panel-title">已捕获达人</span>
          <span class="tk-panel-count" id="tk-panel-count">0</span>
        </div>
        <button class="tk-minimize-btn" id="tk-minimize-btn">▼</button>
      </div>
      <div class="tk-panel-body" id="tk-panel-body">
        <div class="tk-empty-state" id="tk-empty-state">
          <span class="tk-empty-icon">📭</span>
          <span class="tk-empty-text">暂无捕获数据</span>
        </div>
        <div id="tk-creator-list"></div>
      </div>
      <div class="tk-panel-footer">
        <button class="tk-export-btn" id="tk-submit-btn" disabled>� 提交服务器</button>
        <button class="tk-clear-btn" id="tk-clear-btn">🗑 清空</button>
      </div>
    `;
        document.body.appendChild(panel);

        document.getElementById('tk-panel-header').addEventListener('click', togglePanel);
        document.getElementById('tk-submit-btn').addEventListener('click', submitToServer);
        document.getElementById('tk-clear-btn').addEventListener('click', clearCaptured);
    }

    function injectCaptureButtons() {
        console.log('[TK捕获助手] 开始注入按钮...');

        let injectedCount = 0;
        const rows = document.querySelectorAll('table tbody tr');

        rows.forEach((row, index) => {
            try {
                if (row.querySelector('.tk-capture-btn') || row.querySelector('.tk-captured-badge')) return;

                const checkbox = row.querySelector('input[type="checkbox"]');
                if (!checkbox) return;
                const cid = checkbox.value;
                if (!cid || cid.length < 10) return;

                const nameSpan = row.querySelector('span[class*="text-body-m-medium"]');
                if (!nameSpan) return;
                const creatorName = nameSpan.textContent.trim();
                if (!creatorName || creatorName.length > 100 || creatorName.length < 2) return;

                const detailUrl = `/connection/creator/detail?cid=${cid}`;
                const btn = createCaptureButton(creatorName, detailUrl, index);

                const lastTd = row.querySelector('td:last-child');
                if (!lastTd) return;

                const inviteBtn = Array.from(lastTd.querySelectorAll('button')).find(b => b.textContent.includes('邀请'));
                if (inviteBtn) {
                    inviteBtn.parentElement.insertBefore(btn, inviteBtn);
                    const container = inviteBtn.parentElement;
                    container.style.display = 'flex';
                    container.style.alignItems = 'center';
                    container.style.gap = '8px';
                } else {
                    const wrapper = document.createElement('div');
                    wrapper.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-right:8px;';
                    wrapper.appendChild(btn);
                    lastTd.appendChild(wrapper);
                }

                injectedCount++;
                console.log(`[TK捕获助手] 注入成功: ${creatorName}`);
            } catch (err) {
                console.error('[TK捕获助手] 注入失败:', err);
            }
        });

        console.log(`[TK捕获助手] 完成! 注入了 ${injectedCount} 个按钮`);
    } function createCaptureButton(creatorName, detailUrl, index) {
        // 检查是否已捕获
        const isAlreadyCaptured = capturedList.some(c => c.creatorName === creatorName);

        if (isAlreadyCaptured) {
            const badge = document.createElement('span');
            badge.className = 'tk-captured-badge';
            badge.innerHTML = '✅ 已捕获';
            return badge;
        }

        const btn = document.createElement('button');
        btn.className = 'tk-capture-btn';
        btn.setAttribute('data-creator-name', creatorName);
        btn.setAttribute('data-detail-url', detailUrl || '');
        btn.setAttribute('data-index', index);
        btn.innerHTML = '<span class="tk-btn-icon">📥</span> 捕获';

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            captureSingleCreator(btn, creatorName, detailUrl);
        });

        return btn;
    }

    // ============================================================
    // 5. 捕获逻辑
    // ============================================================

    /**
     * 获取达人详情页链接（如果按钮没有直接携带的话）
     */
    function findDetailUrl(btn) {
        // 从按钮的数据属性获取
        let url = btn.getAttribute('data-detail-url');
        if (url) return url;

        // 从行中查找链接
        const row = btn.closest('tr') || btn.closest('[class*="item"]') || btn.closest('[class*="row"]') || btn.closest('[class*="card"]');
        if (row) {
            const link = row.querySelector('a[href*="creator/detail"]') ||
                row.querySelector('a[href*="creator"]') ||
                row.querySelector('a[href*="profile"]');
            if (link) return link.getAttribute('href');
        }

        return '';
    }

    /**
     * 捕获单个达人
     */
    async function captureSingleCreator(btn, creatorName, detailUrl) {
        console.log(`[TK捕获助手] 开始捕获: ${creatorName}`);

        if (!detailUrl) {
            detailUrl = findDetailUrl(btn);
        }

        if (!detailUrl) {
            alert('未找到达人详情页链接');
            console.error('[TK捕获助手] 没有详情页URL');
            return;
        }

        // 更新按钮状态
        btn.disabled = true;
        btn.innerHTML = '<span class="tk-capture-loading"></span> 捕获中...';

        // 先添加一个加载状态到面板
        addCreatorToPanel({
            creatorName: creatorName,
            email: '',
            status: 'loading'
        });

        try {
            // 发送消息给 Background，让它打开详情页提取数据
            chrome.runtime.sendMessage({
                action: 'fetchCreatorEmail',
                data: {
                    creatorName: creatorName,
                    detailUrl: detailUrl,
                    creatorId: btn.getAttribute('data-index')
                }
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('[TK捕获助手] 通信错误:', chrome.runtime.lastError);
                    btn.innerHTML = '<span class="tk-btn-icon">❌</span> 失败';
                    btn.disabled = false;
                    updateCreatorInPanel(creatorName, { status: 'error', email: '获取失败' });
                    return;
                }
                // 实际的数据更新由 background -> content 消息回调处理
                console.log('[TK捕获助手] 消息已发送到background');
            });
        } catch (err) {
            console.error('[TK捕获助手] 捕获错误:', err);
            btn.innerHTML = '<span class="tk-btn-icon">❌</span> 失败';
            setTimeout(() => {
                btn.innerHTML = '<span class="tk-btn-icon">📥</span> 重试';
                btn.disabled = false;
            }, 2000);
        }
    }

    /**
     * 当达人数据成功捕获后的回调
     */
    function onCreatorCaptured(data) {
        console.log('[TK捕获助手] 收到捕获数据:', data);

        // 更新本地数据
        const existingIndex = capturedList.findIndex(c => c.creatorName === data.creatorName);
        if (existingIndex >= 0) {
            capturedList[existingIndex] = data;
        } else {
            capturedList.push(data);
        }

        // 更新面板UI
        updateCreatorInPanel(data.creatorName, data);
        updatePanelCount();

        // 更新对应的按钮状态
        const btns = document.querySelectorAll('.tk-capture-btn');
        btns.forEach(btn => {
            if (btn.getAttribute('data-creator-name') === data.creatorName) {
                const badge = document.createElement('span');
                badge.className = 'tk-captured-badge';
                badge.innerHTML = '✅ 已捕获';
                btn.replaceWith(badge);
            }
        });

        // 如果正在批量捕获，继续下一个
        if (isCapturing) {
            captureNext();
        }
    }

    /**
     * 批量捕获当前页面所有达人
     */
    async function captureAllOnPage() {
        isCapturing = true;
        const captureAllBtn = document.getElementById('tk-capture-all-btn');
        const stopBtn = document.getElementById('tk-stop-capture-btn');

        captureAllBtn.disabled = true;
        captureAllBtn.innerHTML = '<span class="tk-capture-loading"></span> 捕获中...';
        stopBtn.style.display = 'inline-flex';

        // 获取所有未捕获的按钮
        captureNext();
    }

    /**
     * 捕获队列中的下一个
     */
    function captureNext() {
        if (!isCapturing) return;

        const nextBtn = document.querySelector('.tk-capture-btn:not([disabled])');
        if (!nextBtn) {
            // 没有更多可捕获的了
            stopCapture();
            return;
        }

        const creatorName = nextBtn.getAttribute('data-creator-name');
        const detailUrl = nextBtn.getAttribute('data-detail-url');
        captureSingleCreator(nextBtn, creatorName, detailUrl);
    }

    /**
     * 停止批量捕获
     */
    function stopCapture() {
        isCapturing = false;
        const captureAllBtn = document.getElementById('tk-capture-all-btn');
        const stopBtn = document.getElementById('tk-stop-capture-btn');

        if (captureAllBtn) {
            captureAllBtn.disabled = false;
            captureAllBtn.innerHTML = '📥 捕获本页全部';
        }
        if (stopBtn) {
            stopBtn.style.display = 'none';
        }
    }

    // ============================================================
    // 6. 面板操作
    // ============================================================

    function togglePanel() {
        const panel = document.getElementById('tk-float-panel');
        const minimizeBtn = document.getElementById('tk-minimize-btn');
        panelMinimized = !panelMinimized;
        panel.classList.toggle('minimized', panelMinimized);
        minimizeBtn.textContent = panelMinimized ? '▲' : '▼';
    }

    function addCreatorToPanel(data) {
        const listEl = document.getElementById('tk-creator-list');
        const emptyState = document.getElementById('tk-empty-state');

        // 检查是否已存在
        const existing = listEl.querySelector(`[data-panel-name="${CSS.escape(data.creatorName)}"]`);
        if (existing) {
            updateCreatorInPanel(data.creatorName, data);
            return;
        }

        if (emptyState) {
            emptyState.style.display = 'none';
        }

        const item = document.createElement('div');
        item.className = 'tk-creator-item';
        item.setAttribute('data-panel-name', data.creatorName);

        const statusClass = data.status === 'loading' ? 'loading' :
            data.status === 'success' ? 'success' :
                data.status === 'no_email' ? 'no-email' : 'error';
        const statusText = data.status === 'loading' ? '获取中...' :
            data.status === 'success' ? '已获取' :
                data.status === 'no_email' ? '无邮箱' : '失败';

        item.innerHTML = `
      <div class="tk-creator-item-info">
        <span class="tk-creator-name">${escapeHtml(data.creatorName)}</span>
        <span class="tk-creator-email">${data.status === 'loading' ? '正在获取邮箱...' : escapeHtml(data.email || '未找到')}</span>
      </div>
      <span class="tk-creator-status ${statusClass}">${statusText}</span>
    `;

        listEl.appendChild(item);
        updatePanelCount();

        // 滚动到底部
        const body = document.getElementById('tk-panel-body');
        body.scrollTop = body.scrollHeight;
    }

    function updateCreatorInPanel(creatorName, data) {
        const listEl = document.getElementById('tk-creator-list');
        const item = listEl.querySelector(`[data-panel-name="${CSS.escape(creatorName)}"]`);
        if (!item) {
            addCreatorToPanel(data);
            return;
        }

        const statusClass = data.status === 'success' ? 'success' :
            data.status === 'no_email' ? 'no-email' :
                data.status === 'timeout' ? 'no-email' :
                    data.status === 'error' ? 'error' : 'loading';
        const statusText = data.status === 'success' ? '已获取' :
            data.status === 'no_email' ? '无邮箱' :
                data.status === 'timeout' ? '超时' :
                    data.status === 'error' ? '失败' : '获取中...';

        item.querySelector('.tk-creator-email').textContent = data.email || '未找到';
        const statusEl = item.querySelector('.tk-creator-status');
        statusEl.className = `tk-creator-status ${statusClass}`;
        statusEl.textContent = statusText;

        updatePanelCount();
    }

    function updatePanelCount() {
        const countEl = document.getElementById('tk-panel-count');
        const submitBtn = document.getElementById('tk-submit-btn');
        if (countEl) countEl.textContent = capturedList.length;
        if (submitBtn) submitBtn.disabled = capturedList.length === 0;
    }

    function clearCaptured() {
        if (capturedList.length === 0) return;
        if (!confirm('确定要清空所有已捕获的数据吗？')) return;

        capturedList = [];
        const listEl = document.getElementById('tk-creator-list');
        if (listEl) listEl.innerHTML = '';
        const emptyState = document.getElementById('tk-empty-state');
        if (emptyState) emptyState.style.display = 'flex';
        updatePanelCount();

        // 同时清空 Background 中的数据
        chrome.runtime.sendMessage({ action: 'clearCapturedData' });

        // 重新注入捕获按钮（替换"已捕获"标记）
        document.querySelectorAll('.tk-captured-badge').forEach(badge => badge.remove());
        injectCaptureButtons();
    }

    // ============================================================
    // 7. 提交到服务器
    // ============================================================
    async function submitToServer() {
        if (capturedList.length === 0) {
            alert('没有可提交的数据');
            return;
        }

        // 过滤出有邮箱的达人
        const validCreators = capturedList.filter(c => c.email && c.email !== '未找到' && c.email.includes('@'));
        if (validCreators.length === 0) {
            alert('没有包含有效邮箱的达人数据');
            return;
        }

        const submitBtn = document.getElementById('tk-submit-btn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="tk-capture-loading"></span> 提交中...';

        console.log(`[TK捕获助手] 开始提交 ${validCreators.length} 条数据到服务器...`);

        let successCount = 0;
        let failCount = 0;
        let skipCount = 0;
        const errors = [];

        for (const creator of validCreators) {
            try {
                // 通过 background.js 发送请求，避免 Mixed Content 限制
                const result = await new Promise((resolve, reject) => {
                    chrome.runtime.sendMessage({
                        action: 'submitRecipient',
                        data: {
                            email: creator.email,
                            name: creator.creatorName || '',
                            productCategory: creator.category || '',
                            fansCount: creator.followers || ''
                        }
                    }, (response) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else if (response && response.success) {
                            resolve(response.result);
                        } else {
                            reject(new Error(response ? response.error : '未知错误'));
                        }
                    });
                });

                if (result.code === 200) {
                    successCount++;
                    console.log(`[TK捕获助手] ✅ 提交成功: ${creator.creatorName}`);
                } else if (result.code === 500 && result.message && result.message.includes('已存在')) {
                    skipCount++;
                    console.log(`[TK捕获助手] ⏭ 已存在跳过: ${creator.email}`);
                } else {
                    failCount++;
                    errors.push(`${creator.creatorName}: ${result.message}`);
                    console.error(`[TK捕获助手] ❌ 提交失败: ${creator.creatorName}`, result.message);
                }
            } catch (err) {
                failCount++;
                errors.push(`${creator.creatorName}: ${err.message}`);
                console.error(`[TK捕获助手] ❌ 请求错误: ${creator.creatorName}`, err);
            }
        }

        // 恢复按钮状态
        submitBtn.disabled = false;
        submitBtn.innerHTML = '📤 提交服务器';

        // 显示结果
        let msg = `提交完成！\n✅ 成功: ${successCount} 条`;
        if (skipCount > 0) msg += `\n⏭ 已存在: ${skipCount} 条`;
        if (failCount > 0) msg += `\n❌ 失败: ${failCount} 条`;
        if (capturedList.length - validCreators.length > 0) {
            msg += `\n⚠ 无有效邮箱跳过: ${capturedList.length - validCreators.length} 条`;
        }
        if (errors.length > 0) {
            msg += `\n\n失败详情:\n${errors.slice(0, 5).join('\n')}`;
            if (errors.length > 5) msg += `\n...共 ${errors.length} 条失败`;
        }

        alert(msg);
        console.log('[TK捕获助手] 提交完成:', { successCount, skipCount, failCount });
    }

    // ============================================================
    // 工具函数
    // ============================================================
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function debounce(fn, delay) {
        let timer;
        return function (...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // ============================================================
    // 启动！
    // ============================================================

    // 等待页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(init, 2000));
    } else {
        setTimeout(init, 2000); // 等待 SPA 内容渲染
    }

})();
