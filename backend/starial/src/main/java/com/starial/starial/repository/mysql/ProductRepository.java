package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for the real "products" table.
 * Only contains approved live products.
 */
@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    // ─── LEGACY QUERY ───
    @Query("SELECT p FROM Product p WHERE p.categoryIdRaw = :catId OR p.categoryIdRaw LIKE CONCAT(:catId, ',%') OR p.categoryIdRaw LIKE CONCAT('%,', :catId, ',%') OR p.categoryIdRaw LIKE CONCAT('%,', :catId)")
    List<Product> findByCategoryIdRaw(@Param("catId") String catId);

    default List<Product> findByCategoryId(Long categoryId) {
        if (categoryId == null) return List.of();
        return findByCategoryIdRaw(String.valueOf(categoryId));
    }

    // ─── NEW PAGINATION QUERIES ───
    Page<Product> findByStatus(Integer status, Pageable pageable);

    Page<Product> findByStatusAndNameContainingIgnoreCase(Integer status, String name, Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.status = 1 AND (p.categoryIdRaw = :catId OR p.categoryIdRaw LIKE CONCAT(:catId, ',%') OR p.categoryIdRaw LIKE CONCAT('%,', :catId, ',%') OR p.categoryIdRaw LIKE CONCAT('%,', :catId))")
    Page<Product> findActiveByCategoryIdRaw(@Param("catId") String catId, Pageable pageable);

    // ─── UTILS ───
    List<Product> findBySellerId(Long sellerId);
    boolean existsBySku(String sku);
}