package com.example.mailsend.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;

@Component
public class DatabaseConfig implements CommandLineRunner {

    @Autowired
    private DataSource dataSource;

    @Override
    public void run(String... args) throws Exception {
        // 检查表是否存在
        boolean tablesExist = checkTablesExist();
        
        if (!tablesExist) {
            System.out.println("数据库表不存在，正在初始化数据库...");
            ResourceDatabasePopulator populator = new ResourceDatabasePopulator();
            populator.addScript(new ClassPathResource("schema.sql"));
            populator.execute(dataSource);
            System.out.println("数据库初始化完成！");
        } else {
            System.out.println("数据库表已存在，跳过初始化");
        }
    }
    
    private boolean checkTablesExist() {
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            // 检查recipient表是否存在
            ResultSet rs = stmt.executeQuery(
                "SELECT name FROM sqlite_master WHERE type='table' AND name='recipient'"
            );
            return rs.next();
        } catch (Exception e) {
            System.out.println("检查表失败: " + e.getMessage());
            return false;
        }
    }
}
