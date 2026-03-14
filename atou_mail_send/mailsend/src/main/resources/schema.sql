-- 邮件发送系统数据库表结构 (SQLite版本)

-- 1. 发件邮箱账号表
DROP TABLE IF EXISTS sender_account;
CREATE TABLE sender_account (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(100) NOT NULL UNIQUE,
    smtp_password VARCHAR(500) NOT NULL,
    remark VARCHAR(255) DEFAULT NULL,
    status INTEGER DEFAULT 1,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sender_status ON sender_account(status);

-- 2. 邮件模板表
DROP TABLE IF EXISTS mail_template;
CREATE TABLE mail_template (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_name VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    status INTEGER DEFAULT 1,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_template_name ON mail_template(template_name);
CREATE INDEX idx_template_status ON mail_template(status);

-- 3. 关键字表
DROP TABLE IF EXISTS keyword;
CREATE TABLE keyword (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword_name VARCHAR(50) NOT NULL UNIQUE,
    placeholder VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. 收件人邮箱表
DROP TABLE IF EXISTS recipient;
CREATE TABLE recipient (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(100) NOT NULL,
    name VARCHAR(50) DEFAULT NULL,
    product_category VARCHAR(100) DEFAULT NULL,
    fans_count VARCHAR(50) DEFAULT NULL,
    extra_data TEXT DEFAULT NULL,
    is_sent INTEGER DEFAULT 0,
    sender_account_id INTEGER DEFAULT NULL,
    send_time DATETIME DEFAULT NULL,
    is_duplicate INTEGER DEFAULT 0,
    import_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_recipient_email ON recipient(email);
CREATE INDEX idx_recipient_is_sent ON recipient(is_sent);
CREATE INDEX idx_recipient_import_time ON recipient(import_time);
CREATE INDEX idx_recipient_sender_account_id ON recipient(sender_account_id);

-- 5. 邮件发送记录表
DROP TABLE IF EXISTS send_record;
CREATE TABLE send_record (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient_id INTEGER NOT NULL,
    recipient_email VARCHAR(100) NOT NULL,
    sender_account_id INTEGER NOT NULL,
    sender_email VARCHAR(100) NOT NULL,
    template_id INTEGER NOT NULL,
    template_name VARCHAR(100) DEFAULT NULL,
    subject VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    status INTEGER DEFAULT 0,
    error_message VARCHAR(500) DEFAULT NULL,
    send_time DATETIME DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_record_recipient_id ON send_record(recipient_id);
CREATE INDEX idx_record_sender_account_id ON send_record(sender_account_id);
CREATE INDEX idx_record_template_id ON send_record(template_id);
CREATE INDEX idx_record_status ON send_record(status);
CREATE INDEX idx_record_send_time ON send_record(send_time);

-- 插入默认关键字
INSERT INTO keyword (keyword_name, placeholder, description) VALUES
('name', '${name}', '收件人姓名'),
('product_category', '${product_category}', '产品类目'),
('fans_count', '${fans_count}', '粉丝数'),
('email', '${email}', '收件人邮箱');
