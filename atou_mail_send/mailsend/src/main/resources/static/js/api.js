// API 封装
const API = {
    baseUrl: '/api',

    async request(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            }
        };
        const mergedOptions = { ...defaultOptions, ...options };
        
        try {
            const response = await fetch(this.baseUrl + url, mergedOptions);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API Error:', error);
            return { code: 500, message: '网络请求失败' };
        }
    },

    // 发件账号
    senderAccount: {
        list: (email, status) => API.request(`/sender-account/list?email=${email || ''}&status=${status || ''}`),
        enabled: () => API.request('/sender-account/enabled'),
        get: (id) => API.request(`/sender-account/${id}`),
        save: (data) => API.request('/sender-account', { method: 'POST', body: JSON.stringify(data) }),
        delete: (id) => API.request(`/sender-account/${id}`, { method: 'DELETE' }),
        updateStatus: (id, status) => API.request(`/sender-account/${id}/status?status=${status}`, { method: 'PUT' })
    },

    // 邮件模板
    mailTemplate: {
        list: (name, status) => API.request(`/mail-template/list?templateName=${name || ''}&status=${status || ''}`),
        enabled: () => API.request('/mail-template/enabled'),
        get: (id) => API.request(`/mail-template/${id}`),
        save: (data) => API.request('/mail-template', { method: 'POST', body: JSON.stringify(data) }),
        delete: (id) => API.request(`/mail-template/${id}`, { method: 'DELETE' }),
        updateStatus: (id, status) => API.request(`/mail-template/${id}/status?status=${status}`, { method: 'PUT' })
    },

    // 关键字
    keyword: {
        list: (name) => API.request(`/keyword/list?keywordName=${name || ''}`),
        all: () => API.request('/keyword/all'),
        get: (id) => API.request(`/keyword/${id}`),
        save: (data) => API.request('/keyword', { method: 'POST', body: JSON.stringify(data) }),
        delete: (id) => API.request(`/keyword/${id}`, { method: 'DELETE' })
    },

    // 收件人
    recipient: {
        page: (email, isSent, pageNum, pageSize) => 
            API.request(`/recipient/page?email=${email || ''}&isSent=${isSent ?? ''}&pageNum=${pageNum}&pageSize=${pageSize}`),
        unsent: () => API.request('/recipient/unsent'),
        get: (id) => API.request(`/recipient/${id}`),
        save: (data) => API.request('/recipient', { method: 'POST', body: JSON.stringify(data) }),
        delete: (id) => API.request(`/recipient/${id}`, { method: 'DELETE' }),
        deleteBatch: (ids) => API.request('/recipient/batch', { method: 'DELETE', body: JSON.stringify(ids) }),
        import: async (file) => {
            const formData = new FormData();
            formData.append('file', file);
            const response = await fetch('/api/recipient/import', { method: 'POST', body: formData });
            return response.json();
        }
    },

    // 邮件发送
    mail: {
        send: (data) => API.request('/mail/send', { method: 'POST', body: JSON.stringify(data) }),
        preview: (templateId, recipientId) => 
            API.request(`/mail/preview?templateId=${templateId}&recipientId=${recipientId || ''}`),
        recordPage: (email, status, pageNum, pageSize) =>
            API.request(`/mail/record/page?recipientEmail=${email || ''}&status=${status ?? ''}&pageNum=${pageNum}&pageSize=${pageSize}`),
        getRecord: (id) => API.request(`/mail/record/${id}`),
        deleteRecord: (id) => API.request(`/mail/record/${id}`, { method: 'DELETE' }),
        deleteRecordBatch: (ids) => API.request('/mail/record/batch', { method: 'DELETE', body: JSON.stringify(ids) })
    }
};

// 工具函数
const Utils = {
    showAlert(message, type = 'success') {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        document.body.appendChild(alertDiv);
        setTimeout(() => alertDiv.remove(), 3000);
    },

    formatDate(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleString('zh-CN');
    },

    statusBadge(status, type = 'account') {
        if (type === 'account' || type === 'template') {
            return status === 1 
                ? '<span class="badge bg-success">启用</span>' 
                : '<span class="badge bg-secondary">禁用</span>';
        } else if (type === 'send') {
            const map = {
                0: '<span class="badge bg-warning">待发送</span>',
                1: '<span class="badge bg-success">发送成功</span>',
                2: '<span class="badge bg-danger">发送失败</span>'
            };
            return map[status] || '-';
        } else if (type === 'recipient') {
            return status === 1 
                ? '<span class="badge bg-success">已发送</span>' 
                : '<span class="badge bg-warning">未发送</span>';
        }
    }
};
