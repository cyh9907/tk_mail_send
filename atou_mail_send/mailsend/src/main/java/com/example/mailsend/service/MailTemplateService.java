package com.example.mailsend.service;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.entity.MailTemplate;
import com.example.mailsend.mapper.MailTemplateMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class MailTemplateService {

    @Autowired
    private MailTemplateMapper mailTemplateMapper;

    public void save(MailTemplate template) {
        if (template.getStatus() == null) {
            template.setStatus(1);
        }
        if (template.getId() == null) {
            mailTemplateMapper.insert(template);
        } else {
            mailTemplateMapper.update(template);
        }
    }

    public void delete(Long id) {
        mailTemplateMapper.deleteById(id);
    }

    public MailTemplate getById(Long id) {
        return mailTemplateMapper.selectById(id);
    }

    public List<MailTemplate> list(String templateName, Integer status) {
        return mailTemplateMapper.selectList(templateName, status);
    }

    public List<MailTemplate> listEnabled() {
        return mailTemplateMapper.selectEnabled();
    }

    public PageResult<MailTemplate> page(String templateName, Integer status, Integer pageNum, Integer pageSize) {
        List<MailTemplate> list = mailTemplateMapper.selectList(templateName, status);
        Long total = mailTemplateMapper.count(templateName, status);
        return PageResult.of(list, total, pageNum, pageSize);
    }
}
