// 关键字管理
const KeywordModule = {
    init() {
        this.render();
        this.loadData();
    },

    render() {
        document.getElementById('page-keyword').innerHTML = `
            <div class="page-header d-flex justify-content-between align-items-center">
                <h4 class="mb-0"><i class="bi bi-key me-2"></i>关键字管理</h4>
                <button class="btn btn-primary" onclick="KeywordModule.showModal()">
                    <i class="bi bi-plus-lg me-1"></i>新增关键字
                </button>
            </div>
            <div class="search-box">
                <div class="row g-3">
                    <div class="col-md-4">
                        <input type="text" class="form-control" id="keyword-search-name" placeholder="关键字名称">
                    </div>
                    <div class="col-md-2">
                        <button class="btn btn-primary w-100" onclick="KeywordModule.loadData()">
                            <i class="bi bi-search me-1"></i>搜索
                        </button>
                    </div>
                </div>
            </div>
            <div class="card">
                <div class="card-body">
                    <div class="alert alert-info">
                        <i class="bi bi-info-circle me-2"></i>
                        关键字用于邮件模板中的动态内容替换。在模板中使用占位符（如 \${name}），发送时会自动替换为收件人对应的数据。
                    </div>
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>关键字名称</th>
                                <th>占位符</th>
                                <th>描述说明</th>
                                <th>创建时间</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="keyword-table-body"></tbody>
                    </table>
                </div>
            </div>

            <!-- 模态框 -->
            <div class="modal fade" id="keywordModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="keywordModalTitle">新增关键字</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="keywordForm">
                                <input type="hidden" id="keyword-id">
                                <div class="mb-3">
                                    <label class="form-label">关键字名称 <span class="text-danger">*</span></label>
                                    <input type="text" class="form-control" id="keyword-name" required 
                                           placeholder="如：name, product_category, fans_count">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">占位符 <span class="text-danger">*</span></label>
                                    <input type="text" class="form-control" id="keyword-placeholder" required
                                           placeholder="如：\${name}, \${product_category}, \${fans_count}">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">描述说明</label>
                                    <textarea class="form-control" id="keyword-description" rows="3"
                                              placeholder="说明该关键字的用途"></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="KeywordModule.save()">保存</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadData() {
        const name = document.getElementById('keyword-search-name')?.value || '';
        
        const res = await API.keyword.list(name);
        if (res.code === 200) {
            const tbody = document.getElementById('keyword-table-body');
            if (res.data && res.data.length > 0) {
                tbody.innerHTML = res.data.map(item => `
                    <tr>
                        <td>${item.id}</td>
                        <td><code>${item.keywordName}</code></td>
                        <td><code>${item.placeholder}</code></td>
                        <td>${item.description || '-'}</td>
                        <td>${Utils.formatDate(item.createTime)}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-primary action-btn" onclick="KeywordModule.edit(${item.id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger action-btn" onclick="KeywordModule.delete(${item.id})">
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
        document.getElementById('keywordModalTitle').textContent = id ? '编辑关键字' : '新增关键字';
        document.getElementById('keywordForm').reset();
        document.getElementById('keyword-id').value = id || '';
        new bootstrap.Modal(document.getElementById('keywordModal')).show();
    },

    async edit(id) {
        const res = await API.keyword.get(id);
        if (res.code === 200 && res.data) {
            this.showModal(id);
            document.getElementById('keyword-name').value = res.data.keywordName;
            document.getElementById('keyword-placeholder').value = res.data.placeholder;
            document.getElementById('keyword-description').value = res.data.description || '';
        }
    },

    async save() {
        const id = document.getElementById('keyword-id').value;
        const data = {
            keywordName: document.getElementById('keyword-name').value,
            placeholder: document.getElementById('keyword-placeholder').value,
            description: document.getElementById('keyword-description').value
        };
        
        if (id) {
            data.id = parseInt(id);
        }

        const res = await API.keyword.save(data);
        if (res.code === 200) {
            Utils.showAlert('保存成功');
            bootstrap.Modal.getInstance(document.getElementById('keywordModal')).hide();
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    },

    async delete(id) {
        if (!confirm('确定要删除该关键字吗？')) return;
        const res = await API.keyword.delete(id);
        if (res.code === 200) {
            Utils.showAlert('删除成功');
            this.loadData();
        } else {
            Utils.showAlert(res.message, 'danger');
        }
    }
};
