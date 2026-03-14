package com.example.mailsend.controller;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.common.Result;
import com.example.mailsend.entity.Recipient;
import com.example.mailsend.service.RecipientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recipient")
public class RecipientController {

    @Autowired
    private RecipientService recipientService;

    @PostMapping("/import")
    public Result<Map<String, Object>> importExcel(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return Result.error("请选择文件");
        }
        String filename = file.getOriginalFilename();
        if (filename == null || (!filename.endsWith(".xls") && !filename.endsWith(".xlsx"))) {
            return Result.error("只支持Excel文件(.xls, .xlsx)");
        }
        try {
            Map<String, Object> result = recipientService.importFromExcel(file);
            return Result.success("导入完成", result);
        } catch (Exception e) {
            return Result.error("导入失败: " + e.getMessage());
        }
    }

    @PostMapping
    public Result<Void> save(@RequestBody Recipient recipient) {
        // 新增时检查邮箱是否已存在
        if (recipient.getId() == null && recipientService.existsByEmail(recipient.getEmail())) {
            return Result.error("该邮箱已存在");
        }
        recipientService.save(recipient);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        recipientService.delete(id);
        return Result.success();
    }

    @DeleteMapping("/batch")
    public Result<Void> deleteBatch(@RequestBody List<Long> ids) {
        recipientService.deleteByIds(ids);
        return Result.success();
    }

    @GetMapping("/{id}")
    public Result<Recipient> getById(@PathVariable Long id) {
        return Result.success(recipientService.getById(id));
    }

    @GetMapping("/page")
    public Result<PageResult<Recipient>> page(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Integer isSent,
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        return Result.success(recipientService.page(email, isSent, pageNum, pageSize));
    }

    @GetMapping("/unsent")
    public Result<List<Recipient>> listUnsent() {
        return Result.success(recipientService.listUnsent());
    }
}
