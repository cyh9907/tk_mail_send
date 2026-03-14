# 邮件批量发送系统 - 部署文档

## 架构说明

本项目是前后端一体化部署，前端静态资源打包在 Spring Boot JAR 包中，无需单独部署前端。
数据库使用 SQLite，无需单独安装数据库服务器，数据文件随应用一起部署。

## 环境要求

- JDK 17+
- Maven 3.6+ (仅打包时需要)

## 一、服务器环境准备

### 1.1 安装 JDK 17

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install openjdk-17-jdk -y

# CentOS/RHEL
sudo yum install java-17-openjdk java-17-openjdk-devel -y

# 验证安装
java -version
```

## 二、打包应用

在开发机器上执行：

```bash
# 进入项目目录
cd mailsend

# 打包 (跳过测试)
mvn clean package -DskipTests

# 打包完成后，JAR 文件位于
# target/mailsend-0.0.1-SNAPSHOT.jar
```

## 三、部署到服务器

### 3.1 上传文件

```bash
# 创建应用目录
sudo mkdir -p /opt/mailsend
sudo chown $USER:$USER /opt/mailsend

# 上传 JAR 包 (在本地执行)
scp target/mailsend-0.0.1-SNAPSHOT.jar user@server:/opt/mailsend/
```

### 3.2 创建配置文件

在服务器上创建生产环境配置：

```bash
cat > /opt/mailsend/application-prod.properties << 'EOF'
# 服务端口
server.port=8080

# SQLite 数据库配置
spring.datasource.url=jdbc:sqlite:/opt/mailsend/mailsend.db
spring.datasource.driver-class-name=org.sqlite.JDBC

# MyBatis 配置
mybatis.mapper-locations=classpath:mapper/*.xml
mybatis.type-aliases-package=com.example.mailsend.entity
mybatis.configuration.map-underscore-to-camel-case=true

# Jasypt 加密密钥 (生产环境请修改)
jasypt.encryptor.password=your-secret-key-change-me
jasypt.encryptor.algorithm=PBEWithMD5AndDES
jasypt.encryptor.iv-generator-classname=org.jasypt.iv.NoIvGenerator

# 文件上传配置
spring.servlet.multipart.max-file-size=10MB
spring.servlet.multipart.max-request-size=10MB

# 日志配置
logging.level.com.example.mailsend=INFO
logging.file.name=/opt/mailsend/logs/app.log
EOF
```

### 3.3 创建启动脚本

```bash
cat > /opt/mailsend/start.sh << 'EOF'
#!/bin/bash
APP_NAME="mailsend"
APP_DIR="/opt/mailsend"
JAR_FILE="$APP_DIR/mailsend-0.0.1-SNAPSHOT.jar"
LOG_FILE="$APP_DIR/logs/startup.log"
PID_FILE="$APP_DIR/app.pid"

mkdir -p $APP_DIR/logs

# 检查是否已运行
if [ -f "$PID_FILE" ]; then
    PID=$(cat $PID_FILE)
    if ps -p $PID > /dev/null 2>&1; then
        echo "应用已在运行中 (PID: $PID)"
        exit 1
    fi
fi

# 启动应用
echo "正在启动 $APP_NAME ..."
nohup java -Xms256m -Xmx512m \
    -jar $JAR_FILE \
    --spring.profiles.active=prod \
    --spring.config.additional-location=$APP_DIR/application-prod.properties \
    > $LOG_FILE 2>&1 &

echo $! > $PID_FILE
echo "应用已启动 (PID: $(cat $PID_FILE))"
echo "日志文件: $LOG_FILE"
EOF

chmod +x /opt/mailsend/start.sh
```

### 3.4 创建停止脚本

```bash
cat > /opt/mailsend/stop.sh << 'EOF'
#!/bin/bash
APP_DIR="/opt/mailsend"
PID_FILE="$APP_DIR/app.pid"

if [ -f "$PID_FILE" ]; then
    PID=$(cat $PID_FILE)
    if ps -p $PID > /dev/null 2>&1; then
        echo "正在停止应用 (PID: $PID)..."
        kill $PID
        sleep 3
        if ps -p $PID > /dev/null 2>&1; then
            kill -9 $PID
        fi
        rm -f $PID_FILE
        echo "应用已停止"
    else
        echo "应用未运行"
        rm -f $PID_FILE
    fi
else
    echo "PID 文件不存在"
fi
EOF

chmod +x /opt/mailsend/stop.sh
```

### 3.5 创建重启脚本

```bash
cat > /opt/mailsend/restart.sh << 'EOF'
#!/bin/bash
APP_DIR="/opt/mailsend"
$APP_DIR/stop.sh
sleep 2
$APP_DIR/start.sh
EOF

chmod +x /opt/mailsend/restart.sh
```

## 四、配置 Systemd 服务 (推荐)

```bash
sudo cat > /etc/systemd/system/mailsend.service << 'EOF'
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
EOF

# 重载配置
sudo systemctl daemon-reload

# 启动服务
sudo systemctl start mailsend

# 开机自启
sudo systemctl enable mailsend

# 查看状态
sudo systemctl status mailsend

# 查看日志
sudo journalctl -u mailsend -f
```

## 五、配置 Nginx 反向代理 (可选)

```bash
sudo apt install nginx -y  # Ubuntu
# 或
sudo yum install nginx -y  # CentOS

# 创建配置
sudo cat > /etc/nginx/conf.d/mailsend.conf << 'EOF'
server {
    listen 80;
    server_name your-domain.com;  # 改为你的域名或IP

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 文件上传大小限制
        client_max_body_size 10M;
    }
}
EOF

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx
```

## 六、防火墙配置

```bash
# Ubuntu (ufw)
sudo ufw allow 80/tcp
sudo ufw allow 8080/tcp

# CentOS (firewalld)
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
```

## 七、访问应用

- 直接访问: `http://服务器IP:8080`
- 通过 Nginx: `http://服务器IP` 或 `http://your-domain.com`

## 八、常用运维命令

```bash
# 启动
sudo systemctl start mailsend

# 停止
sudo systemctl stop mailsend

# 重启
sudo systemctl restart mailsend

# 查看状态
sudo systemctl status mailsend

# 查看实时日志
sudo journalctl -u mailsend -f

# 查看应用日志
tail -f /opt/mailsend/logs/app.log
```

## 九、注意事项

1. **数据库文件**: SQLite 数据库文件 `mailsend.db` 会在首次启动时自动创建在应用目录下

2. **代理配置**: 如果服务器在国内，访问 Gmail SMTP 需要配置代理，修改 `MailSendService.java` 中的代理地址

3. **安全建议**:
   - 修改默认的 Jasypt 加密密钥
   - 使用强密码
   - 配置 HTTPS (可通过 Nginx + Let's Encrypt)
   - 定期备份数据库文件

4. **备份**: 定期备份 SQLite 数据库文件
   ```bash
   cp /opt/mailsend/mailsend.db /opt/mailsend/backup/mailsend_$(date +%Y%m%d).db
   ```

## 十、目录结构

```
/opt/mailsend/
├── mailsend-0.0.1-SNAPSHOT.jar  # 应用 JAR 包
├── mailsend.db                   # SQLite 数据库文件（自动创建）
├── application-prod.properties   # 生产环境配置
├── start.sh                      # 启动脚本
├── stop.sh                       # 停止脚本
├── restart.sh                    # 重启脚本
├── app.pid                       # 进程 ID 文件
└── logs/                         # 日志目录
    ├── app.log
    └── startup.log
```

## 十一、Windows 部署

### 11.1 环境准备
- 安装 JDK 17+

### 11.2 启动应用

创建 `start.bat`:
```batch
@echo off
java -Xms256m -Xmx512m -jar mailsend-0.0.1-SNAPSHOT.jar
pause
```

双击运行即可，数据库文件会自动创建在当前目录。
