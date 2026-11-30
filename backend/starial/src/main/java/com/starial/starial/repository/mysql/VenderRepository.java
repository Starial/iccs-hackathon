package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.Vender;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VenderRepository extends JpaRepository<Vender, Long> {

    Optional<Vender> findByCustomerId(String customerId);

    // ← ADDED: look up vender directly by stored email (avoids cross-DB join)
    Optional<Vender> findByCustomerEmail(String customerEmail);

    Optional<Vender> findBySlug(String slug);

    List<Vender> findByVendorStatus(String vendorStatus);
}