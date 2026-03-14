// 发送记录
const RecordModule = {
    currentPage: 1,
    pageSize: 10,

    init() {
        this.render();
        this.loadData();
    },

    render() {
        document.getElementById('page-record').innerHTML = `
            <div class="page-header d-flex justify-content-between align-items-center">
                <h4 class="mb-0"><i class="bi bi-clock-history me-2"></i>发送记录</h4>
                <button class="btn btn-danger" onclick="RecordModule.deleteSelected()">
                    <i class="bi bi-trash me-1"></i>批量删除
                </button>
            </div>
            <div class="search-box">
                <div class="row g-3">
                    <div class="col-md-4">
                        <input type="text" class="form-control" id="record-search-email" placeholder="收件人邮箱">
                    </div>
                    <div class="col-md-3">
                        <select class="form-select" id="record-search-status">
                            <option value="">全部状态</option>
                            <option value="1">发送成功</option>
                            <option value="2">发送失败</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <button class="btn btn-primary w-100" onclick="RecordModule.search()">
                            <i class="bi bi-search me-1"></i>搜索
                        </button>
                    </div>
                </div>
            </div>
            <div class="card">
                <div class="card-body">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th><input type="checkbox" id="record-check-all" onchange="RecordModule.toggleAll()"></th>
                                <th>ID</th>
                                <th>收件人</th>
                                <th>发件人</th>
                                <th>模板</th>
                                <th>邮件标题</th>
                                <th>状态</th>
                                <th>发送时间</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="record-table-body"></tbody>
                    </table>
                    <div id="record-pagination" class="d-flex justify-content-between align-items-center mt-3"></div>
                </div>
            </div>

            <!-- 详情模态框 -->
            <div class="modal fade" id="recordDetailModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">发送详情</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-3">
                                <div class="col-md-6">
                                    <strong>收件人：</strong><span id="detail-recipient"></span>
                                </div>
                                <div class="col-md-6">
                                    <strong>发件人：</strong><span id="detail-sender"></span>
                                </div>
                            </div>
                            <div class="row mb-3">
                                <div class="col-md-6">
                                    <strong>模板：</strong><span id="detail-template"></span>
                                </div>
                                <div class="col-md-6">
                                    <strong>状态：</strong><span id="detail-status"></span>
                                </div>
                            </div>
                            <div class="mb-3">
                                <strong>邮件标题：</strong><span id="detail-subject"></span>
                            </div>
                            <div class="mb-3" id="detail-error-wrap" style="display:none;">
                                <strong>错误信息：</strong><span id="detail-error" class="text-danger"></span>
                            </div>
                            <hr>
                            <div>
                                <strong>邮件内容：</strong>
                                <div id="detail-content" class="border p-3 mt-2" style="max-height: 400px; overflow-y: auto;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const email = document.getElementById('record-search-email')?.value || '';
        const status = document.getElementById('record-search-status')?.value;
        
        const res = await API.mail.recordPage(email, status, this.currentPage, this.pageSize);
        if (res.code === 200 && res.data) {
            const tbody = document.getElementById('record-table-body');
            const data = res.data;
            
            if (data.list && data.list.length > 0) {
                tbody.innerHTML = data.list.map(item => `
                    <tr>
                        <td><input type="checkbox" class="record-check" value="${item.id}"></td>
                        <td>${item.id}</td>
                        <td>${item.recipientEmail}</td>
                        <td>${item.senderEmail}</td>
                        <td>${item.templateName || '-'}</td>
                        <td>${item.subject}</td>
                        <td>${Utils.statusBadge(item.status, 'send')}</td>
                        <td>${Utils.formatDate(item.sendTime)}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-info action-btn" onclick="RecordModule.showDetail(${item.id})">
                                <i class="bi bi-eye"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger action-btn" onclick="RecordModule.delete(${item.id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">暂无数据</td></tr>';
            }

            this.renderPagination(data.total, data.pages);
        }
    },

    renderPagination(total, pages) {
        const pagination = document.getElementById('record-pagination');
        pagination.innerHTML = `
            <div>共 ${total} 条记录</div>
            <nav>
                <ul class="pagination mb-0">
                    <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="RecordModule.goPage(${this.currentPage - 1})">上一页</a>
                    </li>
                    <li class="page-item active"><span class="page-link">${this.currentPage} / ${pages || 1}</span></li>
                    <li class="page-item ${this.currentPage >= pages ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="RecordModule.goPage(${this.currentPage + 1})">下一页</a>
                    </li>
                </ul>
            </nav>
        `;
    },

    goPage(page) {
        if (page < 1) return;
        this.currentPage = page;
        this.loadData();
    },

    search() {
        this.currentPage = 1;
        this.loadData();
    },

    toggleAll() {
        const checkAll = document.getElementById('record-check-all').checked;
        document.querySelectorAll('.record-check').forEach(cb => cb.checked = checkAll);
    },

    getSelectedIds() {
        return Array.from(document.querySelectorAll('.record-check:checked')).map(cb => parseInt(cb.value));
    },

    async delete(id) {
        if (!confirm('确定要删除该发送记录吗？')) return;
        const res = await API.mail.deleteRecord(id);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async deleteSelected() {
        const ids = this.getSelectedIds();
        if (ids.length === 0) {
            Utils.showAlert('请选择要删除的记录', 'warning');
            return;
        }
        if (!confirm(`确定要删除选中的 ${ids.length} 条记录吗？`)) return;
        
        const res = await API.mail.deleteRecordBatch(ids);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async showDetail(id) {
        const res = await API.mail.getRecord(id);
        if (res.code === 200 && res.data) {
            const record = res.data;
            document.getElementById('detail-recipient').textContent = record.recipientEmail;
            document.getElementById('detail-sender').textContent = record.senderEmail;
            document.getElementById('detail-template').textContent = record.templateName || '-';
            document.getElementById('detail-status').innerHTML = Utils.statusBadge(record.status, 'send');
            document.getElementById('detail-subject').textContent = record.subject;
            document.getElementById('detail-content').innerHTML = record.content;
            
            if (record.errorMessage) {
                document.getElementById('detail-error-wrap').style.display = 'block';
                document.getElementById('detail-error').textContent = record.errorMessage;
            } else {
                document.getElementById('detail-error-wrap').style.display = 'none';
            }

            new bootstrap.Modal(document.getElementById('recordDetailModal')).show();
        }
    }
};
