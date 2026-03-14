// 收件人管理
const RecipientModule = {
    currentPage: 1,
    pageSize: 10,

    init() {
        this.render();
        this.loadData();
    },

    render() {
        document.getElementById('page-recipient').innerHTML = `
            <div class="page-header d-flex justify-content-between align-items-center">
                <h4 class="mb-0"><i class="bi bi-people me-2"></i>收件人管理</h4>
                <div>
                    <button class="btn btn-primary me-2" onclick="RecipientModule.showAddModal()">
                        <i class="bi bi-plus-lg me-1"></i>手动添加
                    </button>
                    <button class="btn btn-success me-2" onclick="RecipientModule.showImportModal()">
                        <i class="bi bi-upload me-1"></i>导入Excel
                    </button>
                    <button class="btn btn-danger" onclick="RecipientModule.deleteSelected()">
                        <i class="bi bi-trash me-1"></i>批量删除
                    </button>
                </div>
            </div>
            <div class="search-box">
                <div class="row g-3">
                    <div class="col-md-4">
                        <input type="text" class="form-control" id="recipient-search-email" placeholder="邮箱地址">
                    </div>
                    <div class="col-md-3">
                        <select class="form-select" id="recipient-search-status">
                            <option value="">全部状态</option>
                            <option value="0">未发送</option>
                            <option value="1">已发送</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <button class="btn btn-primary w-100" onclick="RecipientModule.search()">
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
                                <th><input type="checkbox" id="recipient-check-all" onchange="RecipientModule.toggleAll()"></th>
                                <th>ID</th>
                                <th>邮箱地址</th>
                                <th>姓名</th>
                                <th>产品类目</th>
                                <th>粉丝数</th>
                                <th>发送状态</th>
                                <th>发送账号</th>
                                <th>发送时间</th>
                                <th>创建时间</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="recipient-table-body"></tbody>
                    </table>
                    <div id="recipient-pagination" class="d-flex justify-content-between align-items-center mt-3"></div>
                </div>
            </div>

            <!-- 手动添加模态框 -->
            <div class="modal fade" id="recipientModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="recipientModalTitle">添加收件人</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="recipientForm">
                                <input type="hidden" id="recipient-id">
                                <div class="mb-3">
                                    <label class="form-label">邮箱地址 <span class="text-danger">*</span></label>
                                    <input type="email" class="form-control" id="recipient-email" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">姓名</label>
                                    <input type="text" class="form-control" id="recipient-name">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">产品类目</label>
                                    <input type="text" class="form-control" id="recipient-product-category">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">粉丝数</label>
                                    <input type="text" class="form-control" id="recipient-fans-count" placeholder="例如：5w、1.3w、50000">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="RecipientModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 导入模态框 -->
            <div class="modal fade" id="importModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">导入Excel</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-info">
                                <h6><i class="bi bi-info-circle me-2"></i>导入说明</h6>
                                <ul class="mb-0">
                                    <li>支持 .xls 和 .xlsx 格式</li>
                                    <li>第一行为表头，必须包含 email 或 邮箱 列</li>
                                    <li>可选列：name/姓名、product_category/产品类目、fans_count/粉丝数</li>
                                    <li>其他列将作为扩展数据存储</li>
                                </ul>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">选择文件</label>
                                <input type="file" class="form-control" id="import-file" accept=".xls,.xlsx">
                            </div>
                            <div id="import-result" class="d-none">
                                <div class="alert alert-success">
                                    <strong>导入完成！</strong>
                                    <div>成功：<span id="import-success">0</span> 条</div>
                                    <div>失败：<span id="import-error">0</span> 条</div>
                                    <div>重复：<span id="import-duplicate">0</span> 条</div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">关闭</button>
                            <button type="button" class="btn btn-primary" id="import-btn" onclick="RecipientModule.importFile()">
                                <span class="spinner-border spinner-border-sm d-none" id="import-spinner"></span>
                                开始导入
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const email = document.getElementById('recipient-search-email')?.value || '';
        const isSent = document.getElementById('recipient-search-status')?.value;
        
        const res = await API.recipient.page(email, isSent, this.currentPage, this.pageSize);
        if (res.code === 200 && res.data) {
            const tbody = document.getElementById('recipient-table-body');
            const data = res.data;
            
            if (data.list && data.list.length > 0) {
                tbody.innerHTML = data.list.map(item => `
                    <tr>
                        <td><input type="checkbox" class="recipient-check" value="${item.id}"></td>
                        <td>${item.id}</td>
                        <td>${item.email}</td>
                        <td>${item.name || '-'}</td>
                        <td>${item.productCategory || '-'}</td>
                        <td>${item.fansCount != null ? item.fansCount : '-'}</td>
                        <td>${Utils.statusBadge(item.isSent, 'recipient')}</td>
                        <td>${item.senderEmail || '-'}</td>
                        <td>${Utils.formatDate(item.sendTime)}</td>
                        <td>${Utils.formatDate(item.createTime)}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-primary action-btn" onclick="RecipientModule.edit(${item.id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger action-btn" onclick="RecipientModule.delete(${item.id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="11" class="text-center text-muted">暂无数据</td></tr>';
            }

            // 分页
            this.renderPagination(data.total, data.pages);
        }
    },

    renderPagination(total, pages) {
        const pagination = document.getElementById('recipient-pagination');
        pagination.innerHTML = `
            <div>共 ${total} 条记录</div>
            <nav>
                <ul class="pagination mb-0">
                    <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="RecipientModule.goPage(${this.currentPage - 1})">上一页</a>
                    </li>
                    <li class="page-item active"><span class="page-link">${this.currentPage} / ${pages || 1}</span></li>
                    <li class="page-item ${this.currentPage >= pages ? 'disabled' : ''}">
                        <a class="page-link" href="#" onclick="RecipientModule.goPage(${this.currentPage + 1})">下一页</a>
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
        const checkAll = document.getElementById('recipient-check-all').checked;
        document.querySelectorAll('.recipient-check').forEach(cb => cb.checked = checkAll);
    },

    getSelectedIds() {
        return Array.from(document.querySelectorAll('.recipient-check:checked')).map(cb => parseInt(cb.value));
    },

    showAddModal() {
        document.getElementById('recipientModalTitle').textContent = '添加收件人';
        document.getElementById('recipientForm').reset();
        document.getElementById('recipient-id').value = '';
        new bootstrap.Modal(document.getElementById('recipientModal')).show();
    },

    async edit(id) {
        const res = await API.recipient.get(id);
        if (res.code === 200 && res.data) {
            document.getElementById('recipientModalTitle').textContent = '编辑收件人';
            document.getElementById('recipient-id').value = res.data.id;
            document.getElementById('recipient-email').value = res.data.email;
            document.getElementById('recipient-name').value = res.data.name || '';
            document.getElementById('recipient-product-category').value = res.data.productCategory || '';
            document.getElementById('recipient-fans-count').value = res.data.fansCount || '';
            new bootstrap.Modal(document.getElementById('recipientModal')).show();
        }
    },

    async save() {
        const id = document.getElementById('recipient-id').value;
        const email = document.getElementById('recipient-email').value;
        
        if (!email) {
            Utils.showAlert('请输入邮箱地址', 'warning');
            return;
        }

        const data = {
            email: email,
            name: document.getElementById('recipient-name').value,
            productCategory: document.getElementById('recipient-product-category').value,
            fansCount: document.getElementById('recipient-fans-count').value || null,
            isSent: 0
        };

        if (id) {
            data.id = parseInt(id);
        }

        const res = await API.recipient.save(data);
        if (res.code === 200) {
            Utils.showAlert('保存成功');
            bootstrap.Modal.getInstance(document.getElementById('recipientModal')).hide();
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    showImportModal() {
        document.getElementById('import-file').value = '';
        document.getElementById('import-result').classList.add('d-none');
        new bootstrap.Modal(document.getElementById('importModal')).show();
    },

    async importFile() {
        const fileInput = document.getElementById('import-file');
        if (!fileInput.files.length) {
            Utils.showAlert('请选择文件', 'warning');
            return;
        }

        const btn = document.getElementById('import-btn');
        const spinner = document.getElementById('import-spinner');
        btn.disabled = true;
        spinner.classList.remove('d-none');

        try {
            const res = await API.recipient.import(fileInput.files[0]);
            if (res.code === 200 && res.data) {
                document.getElementById('import-success').textContent = res.data.successCount;
                document.getElementById('import-error').textContent = res.data.errorCount;
                document.getElementById('import-duplicate').textContent = res.data.duplicateCount;
                document.getElementById('import-result').classList.remove('d-none');
                this.loadData();
                Utils.showAlert('导入完成');
            } else {
                Utils.showAlert(res.message, 'danger');
            }
        } catch (e) {
            Utils.showAlert('导入失败', 'danger');
        } finally {
            btn.disabled = false;
            spinner.classList.add('d-none');
        }
    },

    async delete(id) {
        if (!confirm('确定要删除该收件人吗？')) return;
        const res = await API.recipient.delete(id);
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
            Utils.showAlert('请选择要删除的收件人', 'warning');
            return;
        }
        if (!confirm(`确定要删除选中的 ${ids.length} 个收件人吗？`)) return;
        
        const res = await API.recipient.deleteBatch(ids);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    }
};
