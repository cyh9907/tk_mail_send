package com.example.mailsend.service;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.entity.Keyword;
import com.example.mailsend.mapper.KeywordMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class KeywordService {

    @Autowired
    private KeywordMapper keywordMapper;

    public void save(Keyword keyword) {
        if (keyword.getId() == null) {
            keywordMapper.insert(keyword);
        } else {
            keywordMapper.update(keyword);
        }
    }

    public void delete(Long id) {
        keywordMapper.deleteById(id);
    }

    public Keyword getById(Long id) {
        return keywordMapper.selectById(id);
    }

    public Keyword getByName(String keywordName) {
        return keywordMapper.selectByName(keywordName);
    }

    public List<Keyword> list(String keywordName) {
        return keywordMapper.selectList(keywordName);
    }

    public List<Keyword> listAll() {
        return keywordMapper.selectAll();
    }

    public PageResult<Keyword> page(String keywordName, Integer pageNum, Integer pageSize) {
        List<Keyword> list = keywordMapper.selectList(keywordName);
        Long total = keywordMapper.count(keywordName);
        return PageResult.of(list, total, pageNum, pageSize);
    }

    public boolean existsByName(String keywordName) {
        return keywordMapper.selectByName(keywordName) != null;
    }

    public boolean existsByPlaceholder(String placeholder) {
        return keywordMapper.selectByPlaceholder(placeholder) != null;
    }
}
