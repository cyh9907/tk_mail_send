package com.example.mailsend.mapper;

import com.example.mailsend.entity.Keyword;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import java.util.List;

@Mapper
public interface KeywordMapper {
    
    int insert(Keyword keyword);
    
    int update(Keyword keyword);
    
    int deleteById(@Param("id") Long id);
    
    Keyword selectById(@Param("id") Long id);
    
    Keyword selectByName(@Param("keywordName") String keywordName);
    
    Keyword selectByPlaceholder(@Param("placeholder") String placeholder);
    
    List<Keyword> selectList(@Param("keywordName") String keywordName);
    
    List<Keyword> selectAll();
    
    Long count(@Param("keywordName") String keywordName);
}
