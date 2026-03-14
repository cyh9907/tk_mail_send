package com.example.mailsend.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SendRecord {
    private Long id;
    private Long recipientId;
    private String recipientEmail;
    private Long senderAccountId;
    private String senderEmail;
    private Long templateId;
    private String templateName;
    private String subject;
    private String content;
    private Integer status;
    private String errorMessage;
    private LocalDateTime sendTime;
    private LocalDateTime createTime;
}
