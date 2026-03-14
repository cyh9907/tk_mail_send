package com.example.mailsend.mapper;

import com.example.mailsend.entity.SendRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

@Mapper
public interface SendRecordMapper {
    
    int insert(SendRecord record);
    
    int batchInsert(@Param("list") List<SendRecord> list);
    
    int update(SendRecord record);
    
    int deleteById(@Param("id") Long id);
    
    int deleteByIds(@Param("ids") List<Long> ids);
    
    SendRecord selectById(@Param("id") Long id);
    
    List<SendRecord> selectList(@Param("recipientEmail") String recipientEmail, 
                                @Param("status") Integer status,
                                @Param("offset") Integer offset, 
                                @Param("limit") Integer limit);
    
    Long count(@Param("recipientEmail") String recipientEmail, @Param("status") Integer status);
}
