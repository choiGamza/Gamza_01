package com.spring.global.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI gamzaOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Gamza WorkSpace API")
                        .description("사내 그룹웨어 백엔드 REST API 문서 (Spring Boot 3 + Java 17)")
                        .version("v2.0"));
    }
}
