package com.example.mailsend.controller;

import com.example.mailsend.common.PageResult;
import com.example.mailsend.common.Result;
import com.example.mailsend.entity.Keyword;
import com.example.mailsend.service.KeywordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/keyword")
public class KeywordController {

    @Autowired
    private KeywordService keywordService;

    @PostMapping
    public Result<Void> save(@RequestBody Keyword keyword) {
        // 新增时检查是否已存在
        if (keyword.getId() == null) {
            if (keywordService.existsByName(keyword.getKeywordName())) {
                return Result.error("关键字名称已存在");
            }
            if (keywordService.existsByPlaceholder(keyword.getPlaceholder())) {
                return Result.error("占位符已存在");
            }
        }
        keywordService.save(keyword);
        return Result.success();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        keywordService.delete(id);
        return Result.success();
    }

    @GetMapping("/{id}")
    public Result<Keyword> getById(@PathVariable Long id) {
        return Result.success(keywordService.getById(id));
    }

    @GetMapping("/list")
    public Result<List<Keyword>> list(@RequestParam(required = false) String keywordName) {
        return Result.success(keywordService.list(keywordName));
    }

    @GetMapping("/all")
    public Result<List<Keyword>> listAll() {
        return Result.success(keywordService.listAll());
    }

    @GetMapping("/page")
    public Result<PageResult<Keyword>> page(
            @RequestParam(required = false) String keywordName,
            @RequestParam(defaultValue = "1") Integer pageNum,
            @RequestParam(defaultValue = "10") Integer pageSize) {
        return Result.success(keywordService.page(keywordName, pageNum, pageSize));
    }
}
