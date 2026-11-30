package com.starial.starial.model; // MOVED TO STANDARD PACKAGE

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name")
    private String name;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "slug")
    private String slug;

    @Column(name = "image")
    private String image;

    @Column(name = "banner")
    private String banner;

    @Column(name = "row_order")
    private Integer rowOrder;

    @Column(name = "parent_order")
    private Integer parentOrder;

    @Column(name = "status")
    private Integer status;

    @Column(name = "clicks")
    private Integer clicks;
}