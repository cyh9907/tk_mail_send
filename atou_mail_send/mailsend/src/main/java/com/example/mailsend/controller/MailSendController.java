package com.example.mailsend.controller;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.common.Result;
import com.example.mailsend.entity.SendRecord;
import com.example.mailsend.service.MailSendService;
import com.example.mailsend.service.SendRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/mail")
public class MailSendController {

    @Autowired
    private MailSendService mailSendService;

    @Autowired
    private SendRecordService sendRecordService;

    /**
     * 批量发送邮件
     */
    @PostMapping("/send")
    public Result<Map<String, Object>> batchSend(@RequestBody Map<String, Object> params) {
        @SuppressWarnings("unchecked")
        List<Integer> recipientIdInts = (List<Integer>) params.get("recipientIds");
        List<Long> recipientIds = recipientIdInts.stream().map(Integer::longValue).toList();
        Long senderAccountId = Long.valueOf(params.get("senderAccountId").toString());
        Long templateId = Long.valueOf(params.get("templateId").toString());

        if (recipientIds == null || recipientIds.isEmpty()) {
            return Result.error("请选择收件人");
        }
        if (senderAccountId == null) {
            return Result.error("请选择发件账号");
        }
        if (templateId == null) {
            return Result.error("请选择邮件模板");
        }

        Map<String, Object> result = mailSendService.batchSend(recipientIds, senderAccountId, templateId);
        if ((Boolean) result.get("success")) {
            return Result.success("发送完成", result);
        } else {
            return Result.error((String) result.get("message"));
        }
    }

    /**
     * 预览邮件
     */
    @GetMapping("/preview")
    public Result<Map<String, String>> preview(
            @RequestParam Long templateId,
            @RequestParam(required = false) Long recipientId) {
        return Result.success(mailSendService.preview(templateId, recipientId));
    }

    /**
     * 发送记录分页查询
     */
    @GetMapping("/record/page")
    public Result<PageResult<SendRecord>> recordPage(
            @RequestParam(required = false) String recipientEmail,
            @RequestParam(required = false) Integer status,
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        return Result.success(sendRecordService.page(recipientEmail, status, pageNum, pageSize));
    }

    /**
     * 获取发送记录详情
     */
    @GetMapping("/record/{id}")
    public Result<SendRecord> getRecord(@PathVariable Long id) {
        return Result.success(sendRecordService.getById(id));
    }

    /**
     * 删除发送记录
     */
    @DeleteMapping("/record/{id}")
    public Result<Void> deleteRecord(@PathVariable Long id) {
        sendRecordService.delete(id);
        return Result.success();
    }

    /**
     * 批量删除发送记录
     */
    @DeleteMapping("/record/batch")
    public Result<Void> deleteRecordBatch(@RequestBody List<Long> ids) {
        sendRecordService.deleteByIds(ids);
        return Result.success();
    }
}
