package com.example.mailsend.controller;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.common.Result;
import com.example.mailsend.entity.MailTemplate;
import com.example.mailsend.service.MailTemplateService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mail-template")
public class MailTemplateController {

    @Autowired
    private MailTemplateService mailTemplateService;

    @PostMapping
    public Result<Void> save(@RequestBody MailTemplate template) {
        mailTemplateService.save(template);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        mailTemplateService.delete(id);
        return Result.success();
    }

    @GetMapping("/{id}")
    public Result<MailTemplate> getById(@PathVariable Long id) {
        return Result.success(mailTemplateService.getById(id));
    }

    @GetMapping("/list")
    public Result<List<MailTemplate>> list(
            @RequestParam(required = false) String templateName,
            @RequestParam(required = false) Integer status) {
        return Result.success(mailTemplateService.list(templateName, status));
    }

    @GetMapping("/enabled")
    public Result<List<MailTemplate>> listEnabled() {
        return Result.success(mailTemplateService.listEnabled());
    }

    @GetMapping("/page")
    public Result<PageResult<MailTemplate>> page(
            @RequestParam(required = false) String templateName,
            @RequestParam(required = false) Integer status,
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        return Result.success(mailTemplateService.page(templateName, status, pageNum, pageSize));
    }

    @PutMapping("/{id}/status")
    public Result<Void> updateStatus(@PathVariable Long id, @RequestParam Integer status) {
        MailTemplate template = new MailTemplate();
        template.setId(id);
        template.setStatus(status);
        mailTemplateService.save(template);
        return Result.success();
    }
}
