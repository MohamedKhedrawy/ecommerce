package com.ecommerce.ecommerce.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Forwards all non-API 404 routes to the Angular SPA index.html,
 * enabling client-side routing to work when pages are accessed directly.
 *
 * NOTE: ErrorViewResolver was removed in Spring Boot 4.x.
 * We now use a catch-all view controller instead.
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // Forward unknown routes to index.html so Angular's router can handle them.
        // API routes (/api/**) are handled by the controllers and won't match these.
        registry.addViewController("/{path:[^\\.]*}").setViewName("forward:/index.html");
        registry.addViewController("/**/{path:[^\\.]*}").setViewName("forward:/index.html");
    }
}
