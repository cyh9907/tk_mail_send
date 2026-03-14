package com.example.mailsend.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MailTemplate {
    private Long id;
    private String templateName;
    private String subject;
    private String content;
    private Integer status;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
