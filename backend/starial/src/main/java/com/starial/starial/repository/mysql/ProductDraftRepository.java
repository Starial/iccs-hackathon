package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.ProductDraft;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductDraftRepository extends JpaRepository<ProductDraft, Long> {

    // Seller sees ALL their own drafts regardless of status
    List<ProductDraft> findBySellerId(Long sellerId);

    // Admin: filter drafts by approval status
    List<ProductDraft> findByProductStatus(String productStatus);

    // Admin: seller + status filter
    List<ProductDraft> findBySellerIdAndProductStatus(Long sellerId, String productStatus);

    // SKU uniqueness check
    boolean existsBySku(String sku);
}