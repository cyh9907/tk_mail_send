// 邮件模板管理
const TemplateModule = {
    init() {
        this.render();
        this.loadData();
    },

    render() {
        document.getElementById('page-template').innerHTML = `
            <div class="page-header d-flex justify-content-between align-items-center">
                <h4 class="mb-0"><i class="bi bi-file-earmark-text me-2"></i>邮件模板管理</h4>
                <button class="btn btn-primary" onclick="TemplateModule.showModal()">
                    <i class="bi bi-plus-lg me-1"></i>新增模板
                </button>
            </div>
            <div class="search-box">
                <div class="row g-3">
                    <div class="col-md-4">
                        <input type="text" class="form-control" id="template-search-name" placeholder="模板名称">
                    </div>
                    <div class="col-md-3">
                        <select class="form-select" id="template-search-status">
                            <option value="">全部状态</option>
                            <option value="1">启用</option>
                            <option value="0">禁用</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <button class="btn btn-primary w-100" onclick="TemplateModule.loadData()">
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
                                <th>模板名称</th>
                                <th>邮件标题</th>
                                <th>状态</th>
                                <th>创建时间</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="template-table-body"></tbody>
                    </table>
                </div>
            </div>

            <!-- 编辑模态框 -->
            <div class="modal fade" id="templateModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="templateModalTitle">新增邮件模板</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="templateForm">
                                <input type="hidden" id="template-id">
                                <div class="mb-3">
                                    <label class="form-label">模板名称 <span class="text-danger">*</span></label>
                                    <input type="text" class="form-control" id="template-name" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">邮件标题 <span class="text-danger">*</span></label>
                                    <input type="text" class="form-control" id="template-subject" required>
                                    <small class="text-muted">支持占位符，如：\${name}、\${product_category}、\${fans_count}</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">邮件正文 <span class="text-danger">*</span></label>
                                    <textarea class="form-control" id="template-content" rows="10" required></textarea>
                                    <small class="text-muted">支持HTML格式和占位符</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">状态</label>
                                    <select class="form-select" id="template-status">
                                        <option value="1">启用</option>
                                        <option value="0">禁用</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="TemplateModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 预览模态框 -->
            <div class="modal fade" id="templatePreviewModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">模板预览</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <strong>邮件标题：</strong>
                                <span id="preview-subject"></span>
                            </div>
                            <hr>
                            <div id="preview-content"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const name = document.getElementById('template-search-name')?.value || '';
        const status = document.getElementById('template-search-status')?.value || '';
        
        const res = await API.mailTemplate.list(name, status);
        if (res.code === 200) {
            const tbody = document.getElementById('template-table-body');
            if (res.data && res.data.length > 0) {
                tbody.innerHTML = res.data.map(item => `
                    <tr>
                        <td>${item.id}</td>
                        <td>${item.templateName}</td>
                        <td>${item.subject}</td>
                        <td>${Utils.statusBadge(item.status, 'template')}</td>
                        <td>${Utils.formatDate(item.createTime)}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-info action-btn" onclick="TemplateModule.preview(${item.id})">
                                <i class="bi bi-eye"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-primary action-btn" onclick="TemplateModule.edit(${item.id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-${item.status === 1 ? 'warning' : 'success'} action-btn" 
                                    onclick="TemplateModule.toggleStatus(${item.id}, ${item.status})">
                                <i class="bi bi-${item.status === 1 ? 'pause' : 'play'}"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger action-btn" onclick="TemplateModule.delete(${item.id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">暂无数据</td></tr>';
            }
        }
    },

    showModal(id = null) {
        document.getElementById('templateModalTitle').textContent = id ? '编辑邮件模板' : '新增邮件模板';
        document.getElementById('templateForm').reset();
        document.getElementById('template-id').value = id || '';
        new bootstrap.Modal(document.getElementById('templateModal')).show();
    },

    async edit(id) {
        const res = await API.mailTemplate.get(id);
        if (res.code === 200 && res.data) {
            this.showModal(id);
            document.getElementById('template-name').value = res.data.templateName;
            document.getElementById('template-subject').value = res.data.subject;
            document.getElementById('template-content').value = res.data.content;
            document.getElementById('template-status').value = res.data.status;
        }
    },

    async preview(id) {
        const res = await API.mail.preview(id);
        if (res.code === 200 && res.data) {
            document.getElementById('preview-subject').textContent = res.data.subject;
            document.getElementById('preview-content').innerHTML = res.data.content;
            new bootstrap.Modal(document.getElementById('templatePreviewModal')).show();
        }
    },

    async save() {
        const id = document.getElementById('template-id').value;
        const data = {
            templateName: document.getElementById('template-name').value,
            subject: document.getElementById('template-subject').value,
            content: document.getElementById('template-content').value,
            status: parseInt(document.getElementById('template-status').value)
        };
        
        if (id) {
            data.id = parseInt(id);
        }

        const res = await API.mailTemplate.save(data);
        if (res.code === 200) {
            Utils.showAlert('保存成功');
            bootstrap.Modal.getInstance(document.getElementById('templateModal')).hide();
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async toggleStatus(id, currentStatus) {
        const newStatus = currentStatus === 1 ? 0 : 1;
        const res = await API.mailTemplate.updateStatus(id, newStatus);
        if (res.code === 200) {
            Utils.showAlert('状态更新成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async delete(id) {
        if (!confirm('确定要删除该模板吗？')) return;
        const res = await API.mailTemplate.delete(id);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    }
};
