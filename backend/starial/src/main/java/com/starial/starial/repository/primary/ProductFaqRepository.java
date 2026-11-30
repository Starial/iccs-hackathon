package com.starial.starial.repository.primary;

import com.starial.starial.model.ProductFaq;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductFaqRepository extends JpaRepository<ProductFaq, Long> {
    List<ProductFaq> findByProductId(Long productId);
}
