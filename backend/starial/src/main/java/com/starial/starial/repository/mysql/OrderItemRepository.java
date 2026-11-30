package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);
    List<OrderItem> findBySellerId(Long sellerId);
    List<OrderItem> findByProductId(Long productId);
    List<OrderItem> findBySellerIdAndItemStatus(Long sellerId, String itemStatus);
}