package com.starial.starial.repository.primary;

import com.starial.starial.model.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, String> {

    // Standard lookup — used for general queries
    Optional<Customer> findByEmail(String email);
    Optional<Customer> findByMobile(String mobile);

    // JOIN FETCH ensures sellerProfile is always loaded in a single query.
    // Use this in SellerController and ProductAnalysisController where
    // sellerProfile or location data is needed — avoids LazyInitializationException
    // when the Hibernate session from the security filter has already closed.
    @Query("SELECT c FROM Customer c LEFT JOIN FETCH c.sellerProfile WHERE c.email = :email")
    Optional<Customer> findByEmailWithSellerProfile(@Param("email") String email);
}