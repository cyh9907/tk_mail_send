package com.example.mailsend.service;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.entity.SendRecord;
import com.example.mailsend.mapper.SendRecordMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SendRecordService {

    @Autowired
    private SendRecordMapper sendRecordMapper;

    public void save(SendRecord record) {
        if (record.getId() == null) {
            sendRecordMapper.insert(record);
        } else {
            sendRecordMapper.update(record);
        }
    }

    public void batchSave(List<SendRecord> records) {
        if (records != null && !records.isEmpty()) {
            sendRecordMapper.batchInsert(records);
        }
    }

    public void delete(Long id) {
        sendRecordMapper.deleteById(id);
    }

    public void deleteByIds(List<Long> ids) {
        if (ids != null && !ids.isEmpty()) {
            sendRecordMapper.deleteByIds(ids);
        }
    }

    public SendRecord getById(Long id) {
        return sendRecordMapper.selectById(id);
    }

    public PageResult<SendRecord> page(String recipientEmail, Integer status, Integer pageNum, Integer pageSize) {
        int offset = (pageNum - 1) * pageSize;
        List<SendRecord> list = sendRecordMapper.selectList(recipientEmail, status, offset, pageSize);
        Long total = sendRecordMapper.count(recipientEmail, status);
        return PageResult.of(list, total, pageNum, pageSize);
    }
}
