// 发件账号管理
const SenderModule = {
    init() {
        this.render();
        this.loadData();
    },

    render() {
        document.getElementById('page-sender').innerHTML = `
            <div class="page-header d-flex justify-content-between align-items-center">
                <h4 class="mb-0"><i class="bi bi-person-badge me-2"></i>发件账号管理</h4>
                <button class="btn btn-primary" onclick="SenderModule.showModal()">
                    <i class="bi bi-plus-lg me-1"></i>新增账号
                </button>
            </div>
            <div class="search-box">
                <div class="row g-3">
                    <div class="col-md-4">
                        <input type="text" class="form-control" id="sender-search-email" placeholder="邮箱地址">
                    </div>
                    <div class="col-md-3">
                        <select class="form-select" id="sender-search-status">
                            <option value="">全部状态</option>
                            <option value="1">启用</option>
                            <option value="0">禁用</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <button class="btn btn-primary w-100" onclick="SenderModule.loadData()">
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
                                <th>ID</th>
                                <th>邮箱地址</th>
                                <th>授权码</th>
                                <th>备注</th>
                                <th>状态</th>
                                <th>创建时间</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="sender-table-body"></tbody>
                    </table>
                </div>
            </div>

            <!-- 模态框 -->
            <div class="modal fade" id="senderModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="senderModalTitle">新增发件账号</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="senderForm">
                                <input type="hidden" id="sender-id">
                                <div class="mb-3">
                                    <label class="form-label">邮箱地址 <span class="text-danger">*</span></label>
                                    <input type="email" class="form-control" id="sender-email" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">SMTP授权码 <span class="text-danger">*</span></label>
                                    <input type="password" class="form-control" id="sender-password" required>
                                    <small class="text-muted">Google邮箱需要使用应用专用密码</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">备注</label>
                                    <input type="text" class="form-control" id="sender-remark">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">状态</label>
                                    <select class="form-select" id="sender-status">
                                        <option value="1">启用</option>
                                        <option value="0">禁用</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="SenderModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const email = document.getElementById('sender-search-email')?.value || '';
        const status = document.getElementById('sender-search-status')?.value || '';
        
        const res = await API.senderAccount.list(email, status);
        if (res.code === 200) {
            const tbody = document.getElementById('sender-table-body');
            if (res.data && res.data.length > 0) {
                tbody.innerHTML = res.data.map(item => `
                    <tr>
                        <td>${item.id}</td>
                        <td>${item.email}</td>
                        <td><code>${item.smtpPassword || '******'}</code></td>
                        <td>${item.remark || '-'}</td>
                        <td>${Utils.statusBadge(item.status)}</td>
                        <td>${Utils.formatDate(item.createTime)}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-primary action-btn" onclick="SenderModule.edit(${item.id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-${item.status === 1 ? 'warning' : 'success'} action-btn" 
                                    onclick="SenderModule.toggleStatus(${item.id}, ${item.status})">
                                <i class="bi bi-${item.status === 1 ? 'pause' : 'play'}"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger action-btn" onclick="SenderModule.delete(${item.id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">暂无数据</td></tr>';
            }
        }
    },

    showModal(id = null) {
        document.getElementById('senderModalTitle').textContent = id ? '编辑发件账号' : '新增发件账号';
        document.getElementById('senderForm').reset();
        document.getElementById('sender-id').value = id || '';
        document.getElementById('sender-password').required = !id;
        new bootstrap.Modal(document.getElementById('senderModal')).show();
    },

    async edit(id) {
        const res = await API.senderAccount.get(id);
        if (res.code === 200 && res.data) {
            this.showModal(id);
            document.getElementById('sender-email').value = res.data.email;
            document.getElementById('sender-remark').value = res.data.remark || '';
            document.getElementById('sender-status').value = res.data.status;
            document.getElementById('sender-password').value = '';
        }
    },

    async save() {
        const id = document.getElementById('sender-id').value;
        const data = {
            email: document.getElementById('sender-email').value,
            remark: document.getElementById('sender-remark').value,
            status: parseInt(document.getElementById('sender-status').value)
        };
        
        const password = document.getElementById('sender-password').value;
        if (password) {
            data.smtpPassword = password;
        }
        
        if (id) {
            data.id = parseInt(id);
        }

        const res = await API.senderAccount.save(data);
        if (res.code === 200) {
            Utils.showAlert('保存成功');
            bootstrap.Modal.getInstance(document.getElementById('senderModal')).hide();
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async toggleStatus(id, currentStatus) {
        const newStatus = currentStatus === 1 ? 0 : 1;
        const res = await API.senderAccount.updateStatus(id, newStatus);
        if (res.code === 200) {
            Utils.showAlert('状态更新成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async delete(id) {
        if (!confirm('确定要删除该账号吗？')) return;
        const res = await API.senderAccount.delete(id);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    }
};
