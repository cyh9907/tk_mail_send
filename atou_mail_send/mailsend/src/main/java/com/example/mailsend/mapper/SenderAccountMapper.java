package com.example.mailsend.mapper;

import com.example.mailsend.entity.SenderAccount;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

@Mapper
public interface SenderAccountMapper {
    
    int insert(SenderAccount account);
    
    int update(SenderAccount account);
    
    int deleteById(@Param("id") Long id);
    
    SenderAccount selectById(@Param("id") Long id);
    
    SenderAccount selectByEmail(@Param("email") String email);
    
    List<SenderAccount> selectList(@Param("email") String email, @Param("status") Integer status);
    
    List<SenderAccount> selectEnabled();
    
    Long count(@Param("email") String email, @Param("status") Integer status);
}
