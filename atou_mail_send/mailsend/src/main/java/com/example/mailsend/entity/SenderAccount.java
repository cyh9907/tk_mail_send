package com.example.mailsend.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SenderAccount {
    private Long id;
    private String email;
    private String smtpPassword;
    private String remark;
    private Integer status;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
