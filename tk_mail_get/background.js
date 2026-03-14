// ============================================================
// TK达人邮箱捕获助手 - Background Service Worker
// ============================================================

// 存储已捕获的达人数据
let capturedCreators = [];

// 监听来自 Content Script 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'fetchCreatorEmail') {
    handleFetchCreatorEmail(message.data, sender.tab.id)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // 保持消息通道开放（异步响应）
  }

  if (message.action === 'extractedData') {
    // 从详情页提取到数据后的回调
    handleExtractedData(message.data, message.tabId);
    sendResponse({ success: true });
    return false;
  }

  if (message.action === 'getCapturedData') {
    sendResponse({ success: true, data: capturedCreators });
    return false;
  }

  if (message.action === 'clearCapturedData') {
    capturedCreators = [];
    sendResponse({ success: true });
    return false;
  }

  if (message.action === 'submitRecipient') {
    // 在 background 中发送 HTTP 请求，绕过 Mixed Content 限制
    fetch('http://80.251.214.62:8080/api/recipient', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message.data)
    })
      .then(res => res.json())
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // 保持消息通道开放（异步响应）
  }
});

/**
 * 打开达人详情页并提取邮箱信息
 */
async function handleFetchCreatorEmail(creatorData, sourceTabId) {
  const { detailUrl, creatorName, creatorId } = creatorData;

  console.log('[Background] 开始提取邮箱，达人:', creatorName);
  console.log('[Background] 详情页URL:', detailUrl);

  if (!detailUrl) {
    throw new Error('未找到达人详情页链接');
  }

  // 构建完整的详情页 URL
  let fullUrl = detailUrl;
  if (!detailUrl.startsWith('http')) {
    fullUrl = 'https://affiliate.tiktokshopglobalselling.com' + detailUrl;
  }

  console.log('[Background] 完整URL:', fullUrl);

  return new Promise((resolve, reject) => {
    // 在新标签页中打开详情页（后台打开）
    chrome.tabs.create({ url: fullUrl, active: false }, (newTab) => {
      const tabId = newTab.id;
      let timeoutId;

      console.log('[Background] 已打开详情页标签, tabId:', tabId);

      // 监听标签页加载完成
      const onUpdated = (updatedTabId, changeInfo) => {
        if (updatedTabId === tabId && changeInfo.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(onUpdated);

          console.log('[Background] 详情页加载完成，等待3秒后注入脚本...');

          // **关键修复：先注册监听器，再注入脚本**
          // 监听从详情页返回的数据
          const dataListener = (msg, msgSender) => {
            console.log('[Background] 收到消息:', msg.action, '来自:', msgSender);

            if (msg.action === 'detailDataExtracted') {
              const isFromCorrectTab = !msgSender.tab || msgSender.tab.id === tabId;

              if (isFromCorrectTab) {
                console.log('[Background] ✅ 收到详情页数据:', msg.data);

                chrome.runtime.onMessage.removeListener(dataListener);
                clearTimeout(timeoutId);

                const result = {
                  creatorName: creatorName || msg.data.creatorName,
                  creatorId: creatorId,
                  email: msg.data.email || '未找到',
                  followers: msg.data.followers || '',
                  category: msg.data.category || '',
                  status: msg.data.email ? 'success' : 'no_email'
                };

                console.log('[Background] 处理后的结果:', result);

                // 关闭详情页标签
                try { chrome.tabs.remove(tabId); } catch (e) { }

                // 存储数据
                capturedCreators.push(result);

                console.log('[Background] 发送消息到源标签页，tabId:', sourceTabId);

                // 通知源标签页更新UI
                chrome.tabs.sendMessage(sourceTabId, {
                  action: 'creatorCaptured',
                  data: result,
                  totalCount: capturedCreators.length
                });

                resolve(result);
              }
            }
          };

          // 先注册监听器
          chrome.runtime.onMessage.addListener(dataListener);
          console.log('[Background] ✅ 监听器已注册');

          // 等待页面内容加载（SPA 可能需要额外时间）
          setTimeout(() => {
            // 注入数据提取脚本
            console.log('[Background] 开始注入 detail_extractor.js...');
            chrome.scripting.executeScript({
              target: { tabId: tabId },
              files: ['detail_extractor.js']
            }).then(() => {
              console.log('[Background] ✅ 脚本注入成功，等待数据回传...');

              // 设置超时，防止无限等待
              timeoutId = setTimeout(() => {
                console.warn('[Background] ⏰ 提取超时（15秒）');
                chrome.runtime.onMessage.removeListener(dataListener);
                chrome.tabs.onRemoved.removeListener(onRemoved);
                try { chrome.tabs.remove(tabId); } catch (e) { }
                resolve({
                  creatorName: creatorName,
                  creatorId: creatorId,
                  email: '提取超时',
                  status: 'timeout'
                });
              }, 15000);

            }).catch(err => {
              try { chrome.tabs.remove(tabId); } catch (e) { }
              reject(new Error('注入脚本失败: ' + err.message));
            });
          }, 2000); // 等待2秒让SPA内容加载
        }
      };

      // 监听标签被意外关闭
      const onRemoved = (removedTabId) => {
        if (removedTabId === tabId) {
          chrome.tabs.onUpdated.removeListener(onUpdated);
          chrome.tabs.onRemoved.removeListener(onRemoved);
          if (timeoutId) clearTimeout(timeoutId);
          reject(new Error('详情页标签被关闭'));
        }
      };

      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.onRemoved.addListener(onRemoved);
    });
  });
}
