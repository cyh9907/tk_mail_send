// 主入口
document.addEventListener('DOMContentLoaded', function() {
    // 初始化各模块
    SenderModule.init();
    TemplateModule.init();
    KeywordModule.init();
    RecipientModule.init();
    SendModule.init();
    RecordModule.init();

    // 加载统计数据
    loadDashboard();

    // 导航切换
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            
            // 更新导航状态
            document.querySelectorAll('.sidebar .nav-link').forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // 切换页面
            document.querySelectorAll('.page-section').forEach(p => p.classList.remove('active'));
            document.getElementById('page-' + page).classList.add('active');

            // 刷新数据
            switch(page) {
                case 'dashboard':
                    loadDashboard();
                    break;
                case 'sender':
                    SenderModule.loadData();
                    break;
                case 'template':
                    TemplateModule.loadData();
                    break;
                case 'keyword':
                    KeywordModule.loadData();
                    break;
                case 'recipient':
                    RecipientModule.loadData();
                    break;
                case 'send':
                    SendModule.loadSenders();
                    SendModule.loadTemplates();
                    SendModule.loadRecipients();
                    break;
                case 'record':
                    RecordModule.loadData();
                    break;
            }
        });
    });
});

// 加载控制台统计
async function loadDashboard() {
    // 发件账号数
    const senderRes = await API.senderAccount.enabled();
    if (senderRes.code === 200) {
        document.getElementById('stat-sender').textContent = senderRes.data?.length || 0;
    }

    // 模板数
    const templateRes = await API.mailTemplate.enabled();
    if (templateRes.code === 200) {
        document.getElementById('stat-template').textContent = templateRes.data?.length || 0;
    }

    // 待发送
    const unsentRes = await API.recipient.page('', 0, 1, 1);
    if (unsentRes.code === 200) {
        document.getElementById('stat-unsent').textContent = unsentRes.data?.total || 0;
    }

    // 已发送
    const sentRes = await API.recipient.page('', 1, 1, 1);
    if (sentRes.code === 200) {
        document.getElementById('stat-sent').textContent = sentRes.data?.total || 0;
    }
}
