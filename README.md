# TK 达人邮箱捕获与邮件批量发送系统

本项目是一个完整的生态闭环工具，旨在帮助业务人员从 TikTok Shop 达人管理页面批量捕获达人联系方式（主要是邮箱），并集中存储至服务端，随后通过后台的邮件批量发送系统进行营销或沟通邮件的投递。

项目主要由两部分组成：
1. **tk_mail_get (`TK达人邮箱捕获助手` 谷歌浏览器插件)**
2. **atou_mail_send (`邮件批量发送系统` Web服务后台)**

---

## 模块介绍

### 1. tk_mail_get (TK达人邮箱捕获助手)

这是一个基于 Manifest V3 标准的 Google Chrome 浏览器扩展。

- **核心功能**：在 TikTok Shop 全球卖家中心的达人管理页面（Affiliate Creator Connection）运行。支持从页面上读取达人的用户名和 ID，自动后台打开详情页提取邮箱和其他指标（如粉丝量、分类等），最后将捕获的数据直接发送到配置的服务端（邮件发送系统后台）。
- **主要技术栈**：HTML / CSS / JavaScript (Chrome Extension API: `activeTab`, `scripting`, `storage`)
- **使用场景**：在达人广场筛选到达人后，通过此插件自动解析达人邮箱入库。

### 2. atou_mail_send (邮件批量发送系统)

这是一个前后端一体化部署的 Web 应用。兼顾了用于接收插件上报的数据 API，以及自身的邮件模板管理和批量发件机制。

- **核心功能**：
  - 接收插件端上报的收件人数据并落库。
  - Web UI 管理收件人管理、发件箱配置以及邮件发送任务。
  - SQLite 数据库支持，无需依赖庞大的外部数据库集群，一键轻松部署。
- **主要技术栈**：
  - **后端**：Java 17 / Spring Boot / MyBatis / SQLite / Jasypt (加密)
  - **前端**：内置的静态资源直接通过 Spring Boot 托管。

---

## 快速开发与部署

### 针对插件库 (tk_mail_get) 的安装

1. 打开 Google Chrome 或其他基于 Chromium 的浏览器。
2. 访问扩展程序页面：`chrome://extensions/`
3. 打开右上角的 **开发者模式 (Developer mode)** 。
4. 点击 **加载已解压的扩展程序 (Load unpacked)**。
5. 选择本地项目目录下的 `tk_mail_get` 文件夹即可完成安装。

*注意：如果需要更改数据上报的服务器地址，请修改 `tk_mail_get/background.js` 或 `manifest.json` 内的 API 请求地址（如将 `http://80.251.214.62:8080/api/recipient` 替换为您真正的服务侧地址）。*

---

### 针对服务端应用 (atou_mail_send) 的部署

服务端提供了通过 Maven 一体打包并部署的模式。采用 SQLite 的轻量级架构，非常容易在单机服务器上迁移与启动。

#### 1. 环境依赖
- **JDK 17** 或更高版本
- **Maven 3.6+** (仅编译打包需要)

#### 2. 编译打包 (开发机)
```bash
# 进入项目目录
cd atou_mail_send/mailsend

# 跳过测试并打包
mvn clean package -DskipTests

# 打包完成后，产物位于 target/mailsend-0.0.1-SNAPSHOT.jar
```

#### 3. 部署到服务器
创建工作目录并上传 JAR 包：

```bash
sudo mkdir -p /opt/mailsend
sudo chown $USER:$USER /opt/mailsend
# 将 target 下的 jar 包上传至 /opt/mailsend/
```

创建生产环境配置 (`/opt/mailsend/application-prod.properties`)：
```properties
server.port=8080
spring.datasource.url=jdbc:sqlite:/opt/mailsend/mailsend.db
spring.datasource.driver-class-name=org.sqlite.JDBC
mybatis.mapper-locations=classpath:mapper/*.xml
mybatis.type-aliases-package=com.example.mailsend.entity
mybatis.configuration.map-underscore-to-camel-case=true

# 强烈建议在实际生产修改这部分密钥
jasypt.encryptor.password=your-secret-key-change-me
jasypt.encryptor.algorithm=PBEWithMD5AndDES
jasypt.encryptor.iv-generator-classname=org.jasypt.iv.NoIvGenerator

spring.servlet.multipart.max-file-size=10MB
spring.servlet.multipart.max-request-size=10MB
logging.level.com.example.mailsend=INFO
logging.file.name=/opt/mailsend/logs/app.log
```

#### 4. 启动与进程管理

**方式 A: Systemd 配置 (推荐)**  
创建系统服务 `/etc/systemd/system/mailsend.service`：
```ini
[Unit]
Description=Mail Send Application
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/mailsend
ExecStart=/usr/bin/java -Xms256m -Xmx512m -jar /opt/mailsend/mailsend-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod --spring.config.additional-location=/opt/mailsend/application-prod.properties
ExecStop=/bin/kill -15 $MAINPID
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

应用并启动：
```bash
sudo systemctl daemon-reload
sudo systemctl enable mailsend
sudo systemctl start mailsend
```

**方式 B: 脚本化启动**  
您也可以查阅 `atou_mail_send/mailsend/DEPLOY.md` 以获取 `start.sh`, `stop.sh`, `restart.sh` 的详细脚本内容。

#### 5. Windows 极简启动
对于本地 Windows 调试环境，准备好 JDK 后，直接在包所在目录新建 `start.bat` 并运行：
```bat
@echo off
java -Xms256m -Xmx512m -jar mailsend-0.0.1-SNAPSHOT.jar
pause
```

---

## 运维与注意事项

1. **防爆破/爬虫与反代理**：如在公网中运行，建议配置 Nginx 反向代理与 HTTPS，并做好针对 `/api` 层面的请求限流。
2. **数据备份**：业务数据和邮件系统信息记录均通过 SQLite 单文件落盘于应用根目录 (`/opt/mailsend/mailsend.db`)，通过定期执行 `cp` 命令备份此文件即可确保数据安全。
3. **网络连通性**：若部署在中国大陆地区的服务器发送 Gmail 邮件，可能因为网络原因发生阻断，需要额外给服务端环境配置网络代理；插件端访问受墙限制的站点也需自备梯子。

---

## 赞赏与支持

谢谢大家！如果这个生态对您有帮助，让您感到满意的话，欢迎请我喝杯奶茶 🧋。

<img src="wechat_pay.jpg" width="300" alt="微信赞赏码">
