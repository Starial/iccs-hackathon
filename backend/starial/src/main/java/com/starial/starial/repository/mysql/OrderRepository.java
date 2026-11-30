package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    // ── Customer queries ──────────────────────────────────────────────────────
    List<Order> findByUserId(String userId);
    List<Order> findByUserIdOrderByDateAddedDesc(String userId);
    List<Order> findByEmail(String email);

    // ── Seller queries ────────────────────────────────────────────────────────
    List<Order> findBySellerId(Long sellerId);
    List<Order> findBySellerIdOrderByDateAddedDesc(Long sellerId);
    List<Order> findBySellerIdAndStatus(Long sellerId, String status);

    // ── Admin / status queries ────────────────────────────────────────────────
    List<Order> findByStatus(String status);
    List<Order> findByStatusOrderByDateAddedDesc(String status);
    List<Order> findByPlatform(String platform);
    List<Order> findByPaymentMethod(String paymentMethod);
    List<Order> findByPaymentStatus(String paymentStatus);

    // ── Date range ────────────────────────────────────────────────────────────
    List<Order> findByDateAddedBetween(LocalDateTime from, LocalDateTime to);

    // ── POS / Shiprocket ──────────────────────────────────────────────────────
    List<Order> findByIsPosOrder(Integer isPosOrder);
    List<Order> findByIsShiprocketOrder(Integer isShiprocketOrder);

    // ── Stats for dashboard ───────────────────────────────────────────────────
    long countByStatus(String status);
    long countByPaymentStatus(String paymentStatus);

    @Query("SELECT COUNT(o) FROM Order o WHERE o.dateAdded >= :from")
    long countOrdersSince(@Param("from") LocalDateTime from);

    @Query("SELECT SUM(o.finalTotal) FROM Order o WHERE o.status = :status")
    java.math.BigDecimal sumFinalTotalByStatus(@Param("status") String status);

    @Query("SELECT SUM(o.finalTotal) FROM Order o WHERE o.dateAdded BETWEEN :from AND :to")
    java.math.BigDecimal sumRevenueBetween(
            @Param("from") LocalDateTime from,
            @Param("to")   LocalDateTime to);

    // ── Search ────────────────────────────────────────────────────────────────
    @Query("SELECT o FROM Order o WHERE " +
            "o.email LIKE %:q% OR o.mobile LIKE %:q% OR " +
            "o.couponCode LIKE %:q% OR o.promoCode LIKE %:q%")
    List<Order> search(@Param("q") String query);
}