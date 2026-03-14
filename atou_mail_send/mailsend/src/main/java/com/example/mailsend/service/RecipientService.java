package com.example.mailsend.service;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.entity.Recipient;
import com.example.mailsend.mapper.RecipientMapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.*;
import java.util.regex.Pattern;

/**
 * @author chenyuhang
 */
@Service
public class RecipientService {

    @Autowired
    private RecipientMapper recipientMapper;

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
    );

    private final ObjectMapper objectMapper = new ObjectMapper();

    public void save(Recipient recipient) {
        if (recipient.getId() == null) {
            recipient.setIsSent(0);
            recipientMapper.insert(recipient);
        } else {
            recipientMapper.update(recipient);
        }
    }

    /**
     * 检查邮箱是否已存在
     */
    public boolean existsByEmail(String email) {
        return recipientMapper.selectByEmail(email) != null;
    }

    public void delete(Long id) {
        recipientMapper.deleteById(id);
    }

    public void deleteByIds(List<Long> ids) {
        recipientMapper.deleteByIds(ids);
    }

    public Recipient getById(Long id) {
        return recipientMapper.selectById(id);
    }

    public Recipient getByEmail(String email) {
        return recipientMapper.selectByEmail(email);
    }

    public List<Recipient> getByIds(List<Long> ids) {
        return recipientMapper.selectByIds(ids);
    }

    public List<Recipient> listUnsent() {
        return recipientMapper.selectUnsent();
    }

    public PageResult<Recipient> page(String email, Integer isSent, Integer pageNum, Integer pageSize) {
        int offset = (pageNum - 1) * pageSize;
        List<Recipient> list = recipientMapper.selectList(email, isSent, offset, pageSize);
        Long total = recipientMapper.count(email, isSent);
        return PageResult.of(list, total, pageNum, pageSize);
    }

    public void updateSendStatus(Long id, Integer isSent, Long senderAccountId) {
        recipientMapper.updateSendStatus(id, isSent, senderAccountId);
    }

    /**
     * 从Excel导入收件人
     */
    public Map<String, Object> importFromExcel(MultipartFile file) throws Exception {
        List<Recipient> successList = new ArrayList<>();
        List<Map<String, String>> errorList = new ArrayList<>();
        int duplicateCount = 0;

        String filename = file.getOriginalFilename();
        boolean isXlsx = filename != null && filename.endsWith(".xlsx");

        try (InputStream is = file.getInputStream();
             Workbook workbook = isXlsx ? new XSSFWorkbook(is) : new HSSFWorkbook(is)) {

            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(0);
            
            // 解析表头
            Map<String, Integer> headerMap = new HashMap<>();
            if (headerRow != null) {
                for (int i = 0; i < headerRow.getLastCellNum(); i++) {
                    Cell cell = headerRow.getCell(i);
                    if (cell != null) {
                        String header = getCellStringValue(cell).toLowerCase().trim();
                        headerMap.put(header, i);
                    }
                }
            }

            // 确定邮箱列索引
            Integer emailIndex = headerMap.getOrDefault("email", 
                    headerMap.getOrDefault("邮箱", headerMap.getOrDefault("邮箱地址", 0)));
            Integer nameIndex = headerMap.get("name");
            if (nameIndex == null) {
                nameIndex = headerMap.get("姓名");
            }
            Integer productCategoryIndex = headerMap.get("product_category");
            if (productCategoryIndex == null) {
                productCategoryIndex = headerMap.get("产品类目");
            }
            Integer fansCountIndex = headerMap.get("fans_count");
            if (fansCountIndex == null) {
                fansCountIndex = headerMap.get("粉丝数");
            }

            // 遍历数据行
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) {
                    continue;
                }

                Cell emailCell = row.getCell(emailIndex);
                String email = emailCell != null ? getCellStringValue(emailCell).trim() : "";

                if (email.isEmpty()) {
                    continue;
                }

                // 验证邮箱格式
                if (!isValidEmail(email)) {
                    Map<String, String> error = new HashMap<>();
                    error.put("row", String.valueOf(i + 1));
                    error.put("email", email);
                    error.put("reason", "邮箱格式不正确");
                    errorList.add(error);
                    continue;
                }

                // 检查是否已存在 - 重复的跳过不入库
                boolean isDuplicate = recipientMapper.selectByEmail(email) != null;
                if (isDuplicate) {
                    duplicateCount++;
                    continue;  // 跳过重复邮箱
                }

                Recipient recipient = new Recipient();
                recipient.setEmail(email);
                recipient.setIsSent(0);
                recipient.setIsDuplicate(0);

                // 读取姓名
                if (nameIndex != null) {
                    Cell nameCell = row.getCell(nameIndex);
                    if (nameCell != null) {
                        recipient.setName(getCellStringValue(nameCell).trim());
                    }
                }

                // 读取产品类目
                if (productCategoryIndex != null) {
                    Cell productCategoryCell = row.getCell(productCategoryIndex);
                    if (productCategoryCell != null) {
                        recipient.setProductCategory(getCellStringValue(productCategoryCell).trim());
                    }
                }

                // 读取粉丝数
                if (fansCountIndex != null) {
                    Cell fansCountCell = row.getCell(fansCountIndex);
                    if (fansCountCell != null) {
                        recipient.setFansCount(getCellStringValue(fansCountCell).trim());
                    }
                }

                // 读取其他扩展字段
                Map<String, String> extraData = new HashMap<>();
                for (Map.Entry<String, Integer> entry : headerMap.entrySet()) {
                    String key = entry.getKey();
                    if (!"email".equals(key) && !"邮箱".equals(key) && !"邮箱地址".equals(key)
                            && !"name".equals(key) && !"姓名".equals(key)
                            && !"product_category".equals(key) && !"产品类目".equals(key)
                            && !"fans_count".equals(key) && !"粉丝数".equals(key)) {
                        Cell cell = row.getCell(entry.getValue());
                        if (cell != null) {
                            extraData.put(key, getCellStringValue(cell).trim());
                        }
                    }
                }
                if (!extraData.isEmpty()) {
                    recipient.setExtraData(objectMapper.writeValueAsString(extraData));
                }

                successList.add(recipient);
            }

            // 批量插入
            if (!successList.isEmpty()) {
                recipientMapper.batchInsert(successList);
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("successCount", successList.size());
        result.put("errorCount", errorList.size());
        result.put("duplicateCount", duplicateCount);
        result.put("errors", errorList);
        return result;
    }

    private String getCellStringValue(Cell cell) {
        if (cell == null) {
            return "";
        }
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> String.valueOf((long) cell.getNumericCellValue());
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }

    private boolean isValidEmail(String email) {
        return email != null && EMAIL_PATTERN.matcher(email).matches();
    }
}
