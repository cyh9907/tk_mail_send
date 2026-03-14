package com.example.mailsend.controller;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.common.Result;
import com.example.mailsend.entity.SenderAccount;
import com.example.mailsend.service.SenderAccountService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sender-account")
public class SenderAccountController {

    @Autowired
    private SenderAccountService senderAccountService;

    @PostMapping
    public Result<Void> save(@RequestBody SenderAccount account) {
        // 新增时检查邮箱是否已存在
        if (account.getId() == null && senderAccountService.existsByEmail(account.getEmail())) {
            return Result.error("该邮箱已存在");
        }
        senderAccountService.save(account);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        senderAccountService.delete(id);
        return Result.success();
    }

    @GetMapping("/{id}")
    public Result<SenderAccount> getById(@PathVariable Long id) {
        SenderAccount account = senderAccountService.getById(id);
        if (account != null) {
            account.setSmtpPassword("******"); // 隐藏密码
        }
        return Result.success(account);
    }

    @GetMapping("/list")
    public Result<List<SenderAccount>> list(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Integer status) {
        List<SenderAccount> list = senderAccountService.list(email, status);
        // 脱敏密码：显示前4位和后4位，中间用*替代
        list.forEach(a -> a.setSmtpPassword(maskPassword(a.getSmtpPassword())));
        return Result.success(list);
    }
    
    private String maskPassword(String password) {
        if (password == null || password.length() <= 8) {
            return "******";
        }
        String decrypted = senderAccountService.decryptPassword(password);
        if (decrypted == null || decrypted.length() <= 8) {
            return "******";
        }
        return decrypted.substring(0, 4) + "****" + decrypted.substring(decrypted.length() - 4);
    }

    @GetMapping("/enabled")
    public Result<List<SenderAccount>> listEnabled() {
        List<SenderAccount> list = senderAccountService.listEnabled();
        list.forEach(a -> a.setSmtpPassword(maskPassword(a.getSmtpPassword())));
        return Result.success(list);
    }

    @GetMapping("/page")
    public Result<PageResult<SenderAccount>> page(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Integer status,
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        PageResult<SenderAccount> page = senderAccountService.page(email, status, pageNum, pageSize);
        page.getList().forEach(a -> a.setSmtpPassword(maskPassword(a.getSmtpPassword())));
        return Result.success(page);
    }

    @PutMapping("/{id}/status")
    public Result<Void> updateStatus(@PathVariable Long id, @RequestParam Integer status) {
        SenderAccount account = new SenderAccount();
        account.setId(id);
        account.setStatus(status);
        senderAccountService.save(account);
        return Result.success();
    }
}
