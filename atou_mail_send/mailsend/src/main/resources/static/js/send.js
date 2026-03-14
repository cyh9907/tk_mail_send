// 批量发送
const SendModule = {
    currentPage: 1,
    pageSize: 10,

    init() {
        this.render();
        this.loadSenders();
        this.loadTemplates();
        this.loadRecipients();
    },

    render() {
        document.getElementById('page-send').innerHTML = `
            <div class="page-header">
                <h4 class="mb-0"><i class="bi bi-send me-2"></i>批量发送邮件</h4>
            </div>
            
            <div class="row">
                <div class="col-md-4">
                    <div class="card mb-3">
                        <div class="card-header">发送配置</div>
                        <div class="card-body">
                            <div class="mb-3">
                                <label class="form-label">选择发件账号 <span class="text-danger">*</span></label>
                                <select class="form-select" id="send-sender">
                                    <option value="">请选择发件账号</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">选择邮件模板 <span class="text-danger">*</span></label>
                                <select class="form-select" id="send-template" onchange="SendModule.previewTemplate()">
                                    <option value="">请选择邮件模板</option>
                                </select>
                            </div>
                            <button class="btn btn-primary w-100" onclick="SendModule.send()">
                                <i class="bi bi-send me-1"></i>一键发送
                            </button>
                        </div>
                    </div>
                    
                    <div class="card">
                        <div class="card-header">模板预览</div>
                        <div class="card-body">
                            <div id="send-preview">
                                <p class="text-muted">请选择邮件模板查看预览</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-8">
                    <div class="card">
                        <div class="card-header d-flex justify-content-between align-items-center">
                            <span>选择收件人</span>
                            <div>
                                <span class="badge bg-primary" id="selected-count">已选择 0 人</span>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="row g-3 mb-3">
                                <div class="col-md-5">
                                    <input type="text" class="form-control" id="send-search-email" placeholder="邮箱地址">
                                </div>
                                <div class="col-md-4">
                                    <select class="form-select" id="send-search-status">
                                        <option value="0">未发送</option>
                                        <option value="">全部</option>
                                        <option value="1">已发送</option>
                                    </select>
                                </div>
                                <div class="col-md-3">
                                    <button class="btn btn-outline-primary w-100" onclick="SendModule.searchRecipients()">
                                        <i class="bi bi-search me-1"></i>搜索
                                    </button>
                                </div>
                            </div>
                            <table class="table table-hover table-sm">
                                <thead>
                                    <tr>
                                        <th><input type="checkbox" id="send-check-all" onchange="SendModule.toggleAll()"></th>
                                        <th>邮箱</th>
                                        <th>姓名</th>
                                        <th>产品类目</th>
                                        <th>粉丝数</th>
                                        <th>状态</th>
                                    </tr>
                                </thead>
                                <tbody id="send-recipient-body"></tbody>
                            </table>
                            <div id="send-pagination" class="d-flex justify-content-between align-items-center"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 发送结果模态框 -->
            <div class="modal fade" id="sendResultModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">发送结果</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="text-center mb-3">
                                <i class="bi bi-check-circle-fill text-success" style="font-size: 3rem;"></i>
                            </div>
                            <div class="row text-center">
                                <div class="col-6">
                                    <h3 class="text-success" id="result-success">0</h3>
                                    <p class="text-muted">发送成功</p>
                                </div>
                                <div class="col-6">
                                    <h3 class="text-danger" id="result-fail">0</h3>
                                    <p class="text-muted">发送失败</p>
                                </div>
                            </div>
                            <div id="result-fail-list" class="d-none">
                                <hr>
                                <h6>失败详情：</h6>
                                <ul id="fail-list" class="list-group list-group-flush"></ul>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">确定</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 发送中模态框 -->
            <div class="modal fade" id="sendingModal" tabindex="-1" data-bs-backdrop="static" data-bs-keyboard="false">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-body text-center py-5">
                            <div class="spinner-border text-primary mb-3" style="width: 3rem; height: 3rem;" role="status">
                                <span class="visually-hidden">发送中...</span>
                            </div>
                            <h5 class="mb-2">正在发送邮件</h5>
                            <p class="text-muted mb-3" id="sending-status">准备发送...</p>
                            <div class="progress" style="height: 8px;">
                                <div class="progress-bar progress-bar-striped progress-bar-animated" 
                                     id="sending-progress" role="progressbar" style="width: 0%"></div>
                            </div>
                            <small class="text-muted mt-2 d-block" id="sending-count">0 / 0</small>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadSenders() {
        const res = await API.senderAccount.enabled();
        const select = document.getElementById('send-sender');
        // 清空并保留默认选项
        select.innerHTML = '<option value="">请选择发件账号</option>';
        if (res.code === 200 && res.data) {
            res.data.forEach(item => {
                const option = document.createElement('option');
                option.value = item.id;
                option.textContent = item.email + (item.remark ? ` (${item.remark})` : '');
                select.appendChild(option);
            });
        }
    },

    async loadTemplates() {
        const res = await API.mailTemplate.enabled();
        const select = document.getElementById('send-template');
        // 清空并保留默认选项
        select.innerHTML = '<option value="">请选择邮件模板</option>';
        if (res.code === 200 && res.data) {
            res.data.forEach(item => {
                const option = document.createElement('option');
                option.value = item.id;
                option.textContent = item.templateName;
                select.appendChild(option);
            });
        }
    },

    async loadRecipients() {
        const email = document.getElementById('send-search-email')?.value || '';
        const isSent = document.getElementById('send-search-status')?.value;
        
        const res = await API.recipient.page(email, isSent, this.currentPage, this.pageSize);
        if (res.code === 200 && res.data) {
            const tbody = document.getElementById('send-recipient-body');
            const data = res.data;
            
            if (data.list && data.list.length > 0) {
                tbody.innerHTML = data.list.map(item => `
                    <tr>
                        <td><input type="checkbox" class="send-check" value="${item.id}" ${item.isSent === 1 ? 'disabled' : ''} onchange="SendModule.updateCount()"></td>
                        <td>${item.email}</td>
                        <td>${item.name || '-'}</td>
                        <td>${item.productCategory || '-'}</td>
                        <td>${item.fansCount || '-'}</td>
                        <td>${Utils.statusBadge(item.isSent, 'recipient')}</td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">暂无数据</td></tr>';
            }

            this.renderPagination(data.total, data.pages);
            this.updateCount();
        }
    },

    renderPagination(total, pages) {
        const pagination = document.getElementById('send-pagination');
        pagination.innerHTML = `
            <div>共 ${total} 条</div>
            <nav>
                <ul class="pagination pagination-sm mb-0">
                    <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="SendModule.goPage(${this.currentPage - 1})">上一页</a>
                    </li>
                    <li class="page-item active"><span class="page-link">${this.currentPage}/${pages || 1}</span></li>
                    <li class="page-item ${this.currentPage >= pages ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="SendModule.goPage(${this.currentPage + 1})">下一页</a>
                    </li>
                </ul>
            </nav>
        `;
    },

    goPage(page) {
        if (page < 1) return;
        this.currentPage = page;
        this.loadRecipients();
    },

    searchRecipients() {
        this.currentPage = 1;
        this.loadRecipients();
    },

    toggleAll() {
        const checkAll = document.getElementById('send-check-all').checked;
        document.querySelectorAll('.send-check:not(:disabled)').forEach(cb => cb.checked = checkAll);
        this.updateCount();
    },

    updateCount() {
        const count = document.querySelectorAll('.send-check:checked').length;
        document.getElementById('selected-count').textContent = `已选择 ${count} 人`;
    },

    getSelectedIds() {
        return Array.from(document.querySelectorAll('.send-check:checked')).map(cb => parseInt(cb.value));
    },

    async previewTemplate() {
        const templateId = document.getElementById('send-template').value;
        if (!templateId) {
            document.getElementById('send-preview').innerHTML = '<p class="text-muted">请选择邮件模板查看预览</p>';
            return;
        }

        const res = await API.mail.preview(templateId);
        if (res.code === 200 && res.data) {
            document.getElementById('send-preview').innerHTML = `
                <div class="mb-2"><strong>标题：</strong>${res.data.subject}</div>
                <hr>
                <div style="max-height: 300px; overflow-y: auto;">${res.data.content}</div>
            `;
        }
    },

    async send() {
        const recipientIds = this.getSelectedIds();
        const senderAccountId = document.getElementById('send-sender').value;
        const templateId = document.getElementById('send-template').value;

        if (recipientIds.length === 0) {
            Utils.showAlert('请选择收件人', 'warning');
            return;
        }
        if (!senderAccountId) {
            Utils.showAlert('请选择发件账号', 'warning');
            return;
        }
        if (!templateId) {
            Utils.showAlert('请选择邮件模板', 'warning');
            return;
        }

        if (!confirm(`确定要向 ${recipientIds.length} 个收件人发送邮件吗？`)) return;

        // 显示发送中模态框
        const sendingModal = new bootstrap.Modal(document.getElementById('sendingModal'));
        document.getElementById('sending-status').textContent = '正在连接邮件服务器...';
        document.getElementById('sending-progress').style.width = '0%';
        document.getElementById('sending-count').textContent = `0 / ${recipientIds.length}`;
        sendingModal.show();

        // 模拟进度更新
        let progress = 0;
        const progressInterval = setInterval(() => {
            if (progress < 90) {
                progress += Math.random() * 10;
                document.getElementById('sending-progress').style.width = Math.min(progress, 90) + '%';
                document.getElementById('sending-status').textContent = '正在发送邮件，请耐心等待...';
            }
        }, 1000);

        try {
            const res = await API.mail.send({
                recipientIds,
                senderAccountId: parseInt(senderAccountId),
                templateId: parseInt(templateId)
            });

            clearInterval(progressInterval);
            document.getElementById('sending-progress').style.width = '100%';
            document.getElementById('sending-status').textContent = '发送完成！';

            // 延迟关闭发送中模态框
            setTimeout(() => {
                sendingModal.hide();
                
                if (res.code === 200 && res.data) {
                    document.getElementById('result-success').textContent = res.data.successCount;
                    document.getElementById('result-fail').textContent = res.data.failCount;
                    document.getElementById('sending-count').textContent = 
                        `${res.data.successCount + res.data.failCount} / ${recipientIds.length}`;
                    
                    if (res.data.failList && res.data.failList.length > 0) {
                        document.getElementById('result-fail-list').classList.remove('d-none');
                        document.getElementById('fail-list').innerHTML = res.data.failList.map(f => 
                            `<li class="list-group-item">${f.email}: ${f.reason}</li>`
                        ).join('');
                    } else {
                        document.getElementById('result-fail-list').classList.add('d-none');
                    }

                    new bootstrap.Modal(document.getElementById('sendResultModal')).show();
                    this.loadRecipients();
                } else {
                    Utils.showAlert(res.message, 'danger');
                }
            }, 500);

        } catch (error) {
            clearInterval(progressInterval);
            sendingModal.hide();
            Utils.showAlert('发送请求失败: ' + error.message, 'danger');
        }
    }
};
