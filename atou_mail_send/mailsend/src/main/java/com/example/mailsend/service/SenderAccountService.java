package com.example.mailsend.service;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.entity.SenderAccount;
import com.example.mailsend.mapper.SenderAccountMapper;
import com.example.mailsend.util.EncryptUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SenderAccountService {

    @Autowired
    private SenderAccountMapper senderAccountMapper;

    @Autowired
    private EncryptUtil encryptUtil;

    public void save(SenderAccount account) {
        // 加密SMTP密码
        account.setSmtpPassword(encryptUtil.encrypt(account.getSmtpPassword()));
        if (account.getStatus() == null) {
            account.setStatus(1);
        }
        if (account.getId() == null) {
            senderAccountMapper.insert(account);
        } else {
            senderAccountMapper.update(account);
        }
    }

    public void delete(Long id) {
        senderAccountMapper.deleteById(id);
    }

    public SenderAccount getById(Long id) {
        return senderAccountMapper.selectById(id);
    }

    public SenderAccount getByIdWithDecrypt(Long id) {
        SenderAccount account = senderAccountMapper.selectById(id);
        if (account != null) {
            account.setSmtpPassword(encryptUtil.decrypt(account.getSmtpPassword()));
        }
        return account;
    }

    public SenderAccount getByEmail(String email) {
        return senderAccountMapper.selectByEmail(email);
    }

    public List<SenderAccount> list(String email, Integer status) {
        return senderAccountMapper.selectList(email, status);
    }

    public List<SenderAccount> listEnabled() {
        return senderAccountMapper.selectEnabled();
    }

    public PageResult<SenderAccount> page(String email, Integer status, Integer pageNum, Integer pageSize) {
        List<SenderAccount> list = senderAccountMapper.selectList(email, status);
        Long total = senderAccountMapper.count(email, status);
        return PageResult.of(list, total, pageNum, pageSize);
    }

    public boolean existsByEmail(String email) {
        return senderAccountMapper.selectByEmail(email) != null;
    }

    public String decryptPassword(String encryptedPassword) {
        return encryptUtil.decrypt(encryptedPassword);
    }
}
