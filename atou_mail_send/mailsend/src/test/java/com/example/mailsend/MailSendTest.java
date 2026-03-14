package com.example.mailsend;

import jakarta.mail.*;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

/**
 * @author chenyuhang
 */
public class MailSendTest {
    public static void main(String[] args) {
        // --- 配置区域 开始 ---
        // 你的 Gmail 邮箱地址
        final String username = "chenyuhang9907@gmail.com";
        // 你的 16 位应用专用密码 (不要使用 Google 登录密码！)
        final String password = "orlx lwot ypsy qsvu";

        // 接收测试邮件的邮箱 (可以是同一个 Gmail)
        String recipientEmail = "funtrigocollab@gmail.com";
        // --- 配置区域 结束 ---

        // 1. 设置 SMTP 服务器属性
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.host", "smtp.gmail.com");
        props.put("mail.smtp.port", "465");
        props.put("mail.smtp.ssl.enable", "true");
        props.put("mail.smtp.starttls.enable", "false");
        props.put("mail.smtp.socks.host", "127.0.0.1");
        props.put("mail.smtp.socks.port", "7890");

// 调试模式继续开启
        props.put("mail.debug", "true");

        // 2. 获取 Session 会话
        Session session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(username, password);
            }
        });

        try {
            // 3. 创建邮件内容
            Message message = new MimeMessage(session);
            message.setFrom(new InternetAddress(username));
            message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(recipientEmail));
            message.setSubject("SMTP 配置测试");
            message.setText("如果你收到这封邮件，说明 Java SMTP 配置成功！");

            System.out.println("正在连接 Gmail SMTP 服务器...");

            // 4. 发送邮件
            Transport.send(message);

            System.out.println("--------------------------------");
            System.out.println("✅ 成功！邮件已发送。SMTP 配置正确。");
            System.out.println("--------------------------------");

        } catch (MessagingException e) {
            System.err.println("--------------------------------");
            System.err.println("❌ 失败！SMTP 配置有误或连接失败。");
            System.err.println("错误信息: " + e.getMessage());
            System.err.println("--------------------------------");
            e.printStackTrace();
        }
    }
}
