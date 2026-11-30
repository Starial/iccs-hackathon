package com.starial.starial;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.data.web.config.EnableSpringDataWebSupport;

/**
 * StarialApplication — main entry point.
 *
 * @EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO):
 *   Fixes the "Serializing PageImpl instances as-is is not supported" warning by
 *   serializing Page responses through a stable DTO (PagedModel) instead of
 *   directly serializing the PageImpl internal structure.
 */
@SpringBootApplication
@EnableSpringDataWebSupport(
		pageSerializationMode = EnableSpringDataWebSupport.PageSerializationMode.VIA_DTO
)
public class StarialApplication {

	public static void main(String[] args) {
		SpringApplication.run(StarialApplication.class, args);
	}

	@Bean
	@Primary // Forces Spring to use THIS mapper instead of the one in WebClientConfig
	public ObjectMapper primaryObjectMapper() {
		ObjectMapper objectMapper = new ObjectMapper();
		// Registers the Java 8 Date/Time module (JSR-310) to handle LocalDate/LocalDateTime etc.
		objectMapper.registerModule(new JavaTimeModule());
		return objectMapper;
	}
}