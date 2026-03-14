// ============================================================
// TK达人邮箱捕获助手 - 详情页数据提取脚本
// 此脚本被注入到达人详情页中，负责提取邮箱等信息
// ============================================================

(function () {
    'use strict';

    // 防止重复执行
    if (window.__tk_detail_extractor_loaded__) return;
    window.__tk_detail_extractor_loaded__ = true;

    const MAX_WAIT_TIME = 8000;  // 最大等待时间减少到 8 秒
    const CHECK_INTERVAL = 500;  // 每 500ms 检查一次
    const MIN_CHECKS = 3;         // 至少检查3次（1.5秒）

    let elapsed = 0;
    let checkCount = 0;
    let noEmailCount = 0;         // 未找到邮箱的连续次数

    function extractData() {
        const data = {
            creatorName: '',
            email: '',
            followers: '',
            category: ''
        };

        const bodyText = document.body.innerText || '';

        // ======== 提取邮箱 ========

        // 策略1: 精准匹配 — 查找"邮件:"或"邮箱:"标签旁的文本
        //    从截图看，邮箱在 span.text-body-s-regular.break-words.whitespace-pre-wrap 中
        const emailSpans = document.querySelectorAll(
            'span[class*="text-body"][class*="break-words"], ' +
            'span[class*="whitespace-pre-wrap"], ' +
            'span[class*="text-body-s-regular"]'
        );
        for (const span of emailSpans) {
            const text = span.textContent.trim();
            if (text.includes('@') && text.includes('.')) {
                // 验证这是一个合法邮箱
                const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
                if (emailMatch) {
                    data.email = emailMatch[0];
                    break;
                }
            }
        }

        // 策略2: 查找"邮件"或"邮箱"标签附近的内容
        if (!data.email) {
            const allElements = document.querySelectorAll('span, div, p, label');
            for (const el of allElements) {
                const text = el.textContent.trim();
                // 查找标签文本
                if (/^(邮件|邮箱|email|Email|E-mail|contact\s*email)\s*[:：]?\s*$/i.test(text) ||
                    text === '邮件:' || text === '邮箱:' || text === '邮件' || text === '邮箱') {
                    // 尝试在相邻元素中查找邮箱
                    const candidates = [
                        el.nextElementSibling,
                        el.parentElement?.nextElementSibling,
                        el.parentElement?.querySelector(':last-child'),
                        el.closest('div')?.querySelector('a[href^="mailto:"]'),
                    ];
                    for (const candidate of candidates) {
                        if (candidate) {
                            const candidateText = candidate.textContent.trim();
                            const emailMatch = candidateText.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
                            if (emailMatch) {
                                data.email = emailMatch[0];
                                break;
                            }
                        }
                    }
                    if (data.email) break;
                }
            }
        }

        // 策略3: 查找 mailto 链接
        if (!data.email) {
            const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
            if (mailtoLinks.length > 0) {
                data.email = mailtoLinks[0].href.replace('mailto:', '').split('?')[0];
            }
        }

        // 策略4: 从整个页面文本中用正则匹配邮箱
        if (!data.email) {
            const emailRegex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
            const allEmails = bodyText.match(emailRegex);
            if (allEmails && allEmails.length > 0) {
                // 过滤掉平台系统邮箱
                const personalEmails = allEmails.filter(e =>
                    !e.includes('tiktok.com') &&
                    !e.includes('bytedance.com') &&
                    !e.includes('example.com') &&
                    !e.includes('tiktokshop')
                );
                data.email = personalEmails.length > 0 ? personalEmails[0] : '';
            }
        }

        // ======== 提取达人名称 ========
        // 从截图看，达人名称如 "beachybitsandpieces" 在页面突出显示
        // 尝试从 creator-detail-profile-container 区域获取
        const profileContainer = document.querySelector(
            '[class*="creator-detail-profile-container"], ' +
            '[class*="creator-detail"], ' +
            '[class*="profile-container"]'
        );
        if (profileContainer) {
            // 查找名称 - 通常是较大字体的文本
            const nameEl = profileContainer.querySelector(
                '[class*="title"], [class*="name"], h1, h2, h3, ' +
                'span[class*="text-heading"], span[class*="text-title"]'
            );
            if (nameEl) {
                data.creatorName = nameEl.textContent.trim().split('\n')[0].trim();
            }
        }
        if (!data.creatorName) {
            const h1 = document.querySelector('h1, h2');
            if (h1) data.creatorName = h1.textContent.trim().split('\n')[0].trim();
        }

        // ======== 提取类目/分类 ========
        // 策略1: 精确匹配 - 通过固定的 data-e2e 属性
        const categorySpan = document.querySelector('span[data-e2e="6e905dae-25bf-454b"]');
        if (categorySpan) {
            const text = categorySpan.textContent.trim();
            if (text && text.length > 0 && text.length < 50) {
                data.category = text;
            }
        }

        // 策略2: 查找包含购物袋图标附近的类目文本
        if (!data.category) {
            const bagIcons = document.querySelectorAll('svg[class*="Bag"], svg[class*="bag"]');
            for (const icon of bagIcons) {
                const nearbyText = icon.parentElement?.nextElementSibling?.textContent?.trim();
                if (nearbyText && nearbyText.length > 0 && nearbyText.length < 100) {
                    data.category = nearbyText;
                    break;
                }
            }
        }

        // 策略3: 查找带有 | 分隔符的分类文本（多类目）
        if (!data.category) {
            const allSpans = document.querySelectorAll('span, div');
            for (const span of allSpans) {
                const text = span.textContent.trim();
                // 分类通常以 | 分隔，且文本较短
                if (text.includes('|') && text.length < 200 && text.length > 5) {
                    // 验证不是其他内容（如导航栏）
                    const parts = text.split('|').map(p => p.trim());
                    if (parts.length >= 2 && parts.every(p => p.length < 40)) {
                        data.category = text;
                        break;
                    }
                }
            }
        }

        // 策略4: 通用短文本匹配（最后的备用方案）
        if (!data.category) {
            const categorySpans = document.querySelectorAll('span.text-overflow-single, span[class*="text-body"]');
            for (const span of categorySpans) {
                const text = span.textContent.trim();
                // 类目通常是短文本，2-20个字符
                if (text.length >= 2 && text.length <= 20 && !text.includes('@')) {
                    // 检查父元素是否有购物袋图标
                    const hasIcon = span.closest('div')?.querySelector('svg');
                    if (hasIcon) {
                        data.category = text;
                        break;
                    }
                }
            }
        }

        // ======== 提取粉丝数 ========
        // 策略1: DOM直接提取 — 查找包含粉丝数的元素（如 "1.3 万"）
        // 粉丝数通常在 data-e2e="7aed0dd7-48ba-6932" 的 span 中
        const followerSpan = document.querySelector('span[data-e2e="7aed0dd7-48ba-6932"]');
        if (followerSpan) {
            // textContent 会保留 &nbsp; 为 \u00a0
            const rawText = followerSpan.textContent.replace(/[\s\u00a0]+/g, '').trim();
            const fMatch = rawText.match(/([0-9,.]+)([KkMmWw万亿]?)/);
            if (fMatch) {
                data.followers = fMatch[1] + fMatch[2];
            }
        }

        // 策略2: 查找 Customer_group 图标附近的粉丝数
        if (!data.followers) {
            const customerIcons = document.querySelectorAll('svg[class*="Customer_group"], svg[class*="customer_group"]');
            for (const icon of customerIcons) {
                const container = icon.closest('span') || icon.parentElement;
                if (container) {
                    const nearbySpans = container.parentElement?.querySelectorAll('span') || [];
                    for (const span of nearbySpans) {
                        const rawText = span.textContent.replace(/[\s\u00a0]+/g, '');
                        const fMatch = rawText.match(/([0-9,.]+)([KkMmWw万亿])/);
                        if (fMatch) {
                            data.followers = fMatch[1] + fMatch[2];
                            break;
                        }
                    }
                }
                if (data.followers) break;
            }
        }

        // 策略3: 文本搜索 — 查找"粉丝"标签后的数字+单位
        if (!data.followers) {
            const followerLabels = ['粉丝数', '粉丝', 'followers', 'Followers'];
            for (const label of followerLabels) {
                const idx = bodyText.indexOf(label);
                if (idx >= 0) {
                    const afterLabel = bodyText.substring(idx + label.length, idx + label.length + 80);
                    // 将所有空白字符（包括 \u00a0）统一处理后再匹配
                    const cleaned = afterLabel.replace(/[\u00a0]/g, ' ');
                    const numMatch = cleaned.match(/[\s:：]*([0-9,.]+)\s*([KkMmWw万亿]?)/);
                    if (numMatch) {
                        data.followers = (numMatch[1] + numMatch[2]).trim();
                        break;
                    }
                }
            }
        }

        return data;
    }

    function tryExtract() {
        checkCount++;
        const data = extractData();

        // 如果找到了邮箱，立即发送
        if (data.email) {
            console.log('[TK捕获助手] ✅ 详情页数据提取完成:', data);
            console.log('[TK捕获助手] 准备发送消息到 background...');

            // 不等待响应，避免 "message port closed" 错误
            chrome.runtime.sendMessage({
                action: 'detailDataExtracted',
                data: data
            });

            console.log('[TK捕获助手] ✅ 消息已发送');
            return;
        }

        // 未找到邮箱的情况
        noEmailCount++;

        // 快速失败策略：
        // 1. 至少检查3次（1.5秒），确保页面已加载
        // 2. 如果连续5次（2.5秒）都没找到，且页面看起来已加载完成，则返回
        // 3. 否则等待最大超时时间
        const pageLoaded = document.readyState === 'complete' && document.body.innerText.length > 500;

        if (checkCount >= MIN_CHECKS && noEmailCount >= 5 && pageLoaded) {
            console.log('[TK捕获助手] ⚠️ 页面已加载但未找到邮箱，快速返回');

            chrome.runtime.sendMessage({
                action: 'detailDataExtracted',
                data: data
            });

            console.log('[TK捕获助手] ✅ 消息已发送（无邮箱）');
            return;
        }

        // 达到最大超时时间
        if (elapsed >= MAX_WAIT_TIME) {
            console.log('[TK捕获助手] ⏰ 超时，返回数据:', data);

            chrome.runtime.sendMessage({
                action: 'detailDataExtracted',
                data: data
            });

            console.log('[TK捕获助手] ✅ 消息已发送（超时）');
            return;
        }

        // 继续等待页面加载
        elapsed += CHECK_INTERVAL;
        setTimeout(tryExtract, CHECK_INTERVAL);
    }

    // 开始提取
    console.log('[TK捕获助手] 详情页提取脚本已加载，开始提取数据...');
    tryExtract();
})();
