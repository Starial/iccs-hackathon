package com.starial.starial.repository.primary;

import com.starial.starial.model.SellerProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface SellerProfileRepository extends JpaRepository<SellerProfile, Long> {

    List<SellerProfile> findByVendorStatus(String vendorStatus);

    // Direct lookup by the customer FK — bypasses @OneToOne lazy loading entirely.
    // Used in SellerController.getCurrentSellerId() and VendorController
    // so we never rely on customer.getSellerProfile() which returns null
    // when the Hibernate session from the security filter has already closed.
    @Query("SELECT sp FROM SellerProfile sp WHERE sp.customer.id = :customerId")
    Optional<SellerProfile> findByCustomerId(@Param("customerId") String customerId);
}