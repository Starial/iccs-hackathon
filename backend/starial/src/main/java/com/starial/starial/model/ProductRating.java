package com.starial.starial.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.Immutable;
import java.time.LocalDateTime;

@Data
@Entity
@Immutable
@Table(name = "product_rating")
public class ProductRating {

    @Id
    @Column(name = "id")
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "product_id")
    private Long productId;

    @Column(name = "rating")
    private Double rating;

    @Column(name = "images", columnDefinition = "TEXT")
    private String images;

    @Column(name = "comment", columnDefinition = "TEXT")
    private String comment;

    @Column(name = "data_added")
    private LocalDateTime dataAdded;
}
