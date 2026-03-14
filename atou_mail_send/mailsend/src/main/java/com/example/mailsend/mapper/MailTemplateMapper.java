package com.example.mailsend.mapper;

import com.example.mailsend.entity.MailTemplate;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

@Mapper
public interface MailTemplateMapper {
    
    int insert(MailTemplate template);
    
    int update(MailTemplate template);
    
    int deleteById(@Param("id") Long id);
    
    MailTemplate selectById(@Param("id") Long id);
    
    List<MailTemplate> selectList(@Param("templateName") String templateName, @Param("status") Integer status);
    
    List<MailTemplate> selectEnabled();
    
    Long count(@Param("templateName") String templateName, @Param("status") Integer status);
}
