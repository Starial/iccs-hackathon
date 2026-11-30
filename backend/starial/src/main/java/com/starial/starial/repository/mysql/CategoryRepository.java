package com.starial.starial.repository.mysql;

// ✅ FIX: Must import the MySQL version of the entity (model.mysql), NOT model.Category
import com.starial.starial.model.mysql.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    // Finds a category by name for AI mapping
    Optional<Category> findByNameContainingIgnoreCase(String name);

    // Finds subcategories by their parent_id
    List<Category> findByParentId(Long parentId);
}