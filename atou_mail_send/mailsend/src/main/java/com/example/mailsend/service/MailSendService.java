package com.example.mailsend.service;

import com.example.mailsend.entity.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.internet.MimeMessage;
import org.apache.commons.lang3.SystemUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class MailSendService {

    private static final Logger log = LoggerFactory.getLogger(MailSendService.class);

    @Autowired
    private SenderAccountService senderAccountService;

    @Autowired
    private MailTemplateService mailTemplateService;

    @Autowired
    private RecipientService recipientService;

    @Autowired
    private SendRecordService sendRecordService;

    @Autowired
    private KeywordService keywordService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * 批量发送邮件
     */
    public Map<String, Object> batchSend(List<Long> recipientIds, Long senderAccountId, Long templateId) {
        Map<String, Object> result = new HashMap<>();
        int successCount = 0;
        int failCount = 0;
        List<Map<String, String>> failList = new ArrayList<>();

        // 获取发件账号
        SenderAccount senderAccount = senderAccountService.getByIdWithDecrypt(senderAccountId);
        if (senderAccount == null || senderAccount.getStatus() != 1) {
            result.put("success", false);
            result.put("message", "发件账号不存在或已禁用");
            return result;
        }

        // 获取邮件模板
        MailTemplate template = mailTemplateService.getById(templateId);
        if (template == null || template.getStatus() != 1) {
            result.put("success", false);
            result.put("message", "邮件模板不存在或已禁用");
            return result;
        }

        // 获取所有关键字
        List<Keyword> keywords = keywordService.listAll();

        // 创建邮件发送器
        JavaMailSenderImpl mailSender = createMailSender(senderAccount);

        // 获取收件人列表
        List<Recipient> recipients = recipientService.getByIds(recipientIds);

        for (Recipient recipient : recipients) {
            // 跳过已发送的
            if (recipient.getIsSent() == 1) {
                continue;
            }

            SendRecord record = new SendRecord();
            record.setRecipientId(recipient.getId());
            record.setRecipientEmail(recipient.getEmail());
            record.setSenderAccountId(senderAccount.getId());
            record.setSenderEmail(senderAccount.getEmail());
            record.setTemplateId(template.getId());
            record.setTemplateName(template.getTemplateName());

            try {
                // 替换关键字
                String subject = replaceKeywords(template.getSubject(), recipient, keywords);
                String content = replaceKeywords(template.getContent(), recipient, keywords);

                record.setSubject(subject);
                record.setContent(content);

                // 发送邮件
                sendMail(mailSender, senderAccount.getEmail(), recipient.getEmail(), subject, content);

                // 更新状态
                record.setStatus(1);
                record.setSendTime(LocalDateTime.now());
                recipientService.updateSendStatus(recipient.getId(), 1, senderAccount.getId());
                successCount++;

                log.info("邮件发送成功: {} -> {}", senderAccount.getEmail(), recipient.getEmail());

            } catch (Exception e) {
                log.error("邮件发送失败: {} -> {}, 原因: {}", senderAccount.getEmail(), recipient.getEmail(), e.getMessage());
                record.setStatus(2);
                record.setErrorMessage(e.getMessage());
                record.setSendTime(LocalDateTime.now());
                failCount++;

                Map<String, String> fail = new HashMap<>();
                fail.put("email", recipient.getEmail());
                fail.put("reason", e.getMessage());
                failList.add(fail);
            }

            // 保存发送记录
            sendRecordService.save(record);

            // 发送间隔，避免被限流
            try {
                Thread.sleep(1000);
            } catch (InterruptedException ignored) {
            }
        }

        result.put("success", true);
        result.put("successCount", successCount);
        result.put("failCount", failCount);
        result.put("failList", failList);
        return result;
    }

    /**
     * 创建邮件发送器 (使用SSL 465端口 + SOCKS代理)
     */
    private JavaMailSenderImpl createMailSender(SenderAccount account) {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost("smtp.gmail.com");
        mailSender.setUsername(account.getEmail());
        mailSender.setPassword(account.getSmtpPassword());
        mailSender.setPort(465);
        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.ssl.enable", "true");
        props.put("mail.smtp.starttls.enable", "false");
        if (SystemUtils.IS_OS_WINDOWS) {
            // SOCKS代理配置 (用于访问Gmail)
            props.put("mail.smtp.socks.host", "127.0.0.1");
            props.put("mail.smtp.socks.port", "7890");
        }

        // 超时设置
        props.put("mail.smtp.connectiontimeout", "30000");
        props.put("mail.smtp.timeout", "30000");
        props.put("mail.smtp.writetimeout", "30000");
        return mailSender;
    }

    /**
     * 发送邮件
     */
    private void sendMail(JavaMailSenderImpl mailSender, String from, String to, String subject, String content) throws Exception {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(from);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(content, true);
        mailSender.send(message);
    }

    /**
     * 替换关键字
     */
    private String replaceKeywords(String text, Recipient recipient, List<Keyword> keywords) {
        if (text == null) {
            return "";
        }

        String result = text;

        // 替换内置字段
        result = result.replace("${email}", recipient.getEmail() != null ? recipient.getEmail() : "");
        result = result.replace("${name}", recipient.getName() != null ? recipient.getName() : "");
        result = result.replace("${product_category}", recipient.getProductCategory() != null ? recipient.getProductCategory() : "");
        result = result.replace("${fans_count}", recipient.getFansCount() != null ? recipient.getFansCount() : "");

        // 替换扩展字段
        if (recipient.getExtraData() != null && !recipient.getExtraData().isEmpty()) {
            try {
                Map<String, String> extraData = objectMapper.readValue(
                        recipient.getExtraData(), new TypeReference<Map<String, String>>() {
                        });
                for (Map.Entry<String, String> entry : extraData.entrySet()) {
                    result = result.replace("${" + entry.getKey() + "}", entry.getValue() != null ? entry.getValue() : "");
                }
            } catch (Exception e) {
                log.warn("解析扩展数据失败: {}", e.getMessage());
            }
        }

        return result;
    }

    /**
     * 预览邮件内容
     */
    public Map<String, String> preview(Long templateId, Long recipientId) {
        Map<String, String> result = new HashMap<>();

        MailTemplate template = mailTemplateService.getById(templateId);
        if (template == null) {
            result.put("error", "模板不存在");
            return result;
        }

        Recipient recipient = null;
        if (recipientId != null) {
            recipient = recipientService.getById(recipientId);
        }

        // 如果没有指定收件人，使用示例数据
        if (recipient == null) {
            recipient = new Recipient();
            recipient.setEmail("example@email.com");
            recipient.setName("张三");
            recipient.setProductCategory("电子产品");
            recipient.setFansCount("5w");
        }

        List<Keyword> keywords = keywordService.listAll();
        String subject = replaceKeywords(template.getSubject(), recipient, keywords);
        String content = replaceKeywords(template.getContent(), recipient, keywords);

        result.put("subject", subject);
        result.put("content", content);
        return result;
    }
}
