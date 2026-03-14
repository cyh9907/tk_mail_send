package com.example.mailsend.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class Keyword {
    private Long id;
    private String keywordName;
    private String placeholder;
    private String description;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
