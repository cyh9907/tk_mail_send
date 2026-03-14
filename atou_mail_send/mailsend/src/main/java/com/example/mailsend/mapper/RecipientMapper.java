package com.example.mailsend.mapper;

import com.example.mailsend.entity.Recipient;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

@Mapper
public interface RecipientMapper {
    
    int insert(Recipient recipient);
    
    int batchInsert(@Param("list") List<Recipient> list);
    
    int update(Recipient recipient);
    
    int deleteById(@Param("id") Long id);
    
    int deleteByIds(@Param("ids") List<Long> ids);
    
    Recipient selectById(@Param("id") Long id);
    
    Recipient selectByEmail(@Param("email") String email);
    
    List<Recipient> selectList(@Param("email") String email, @Param("isSent") Integer isSent,
                               @Param("offset") Integer offset, @Param("limit") Integer limit);
    
    List<Recipient> selectByIds(@Param("ids") List<Long> ids);
    
    List<Recipient> selectUnsent();
    
    Long count(@Param("email") String email, @Param("isSent") Integer isSent);
    
    int updateSendStatus(@Param("id") Long id, @Param("isSent") Integer isSent,
                         @Param("senderAccountId") Long senderAccountId);
}
