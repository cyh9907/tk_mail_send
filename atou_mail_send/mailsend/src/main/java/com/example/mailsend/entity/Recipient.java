package com.example.mailsend.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class Recipient {
    private Long id;
    private String email;
    private String name;
    private String productCategory;
    private String fansCount;
    private String extraData;
    private Integer isSent;
    private Long senderAccountId;
    private LocalDateTime sendTime;
    private Integer isDuplicate;
    private LocalDateTime importTime;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
    
    // 关联字段
    private String senderEmail;
}
