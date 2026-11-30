//package com.starial.starial.service;
//
//import com.starial.starial.model.Category;
//import org.springframework.stereotype.Service;
//import org.springframework.transaction.annotation.Transactional;
//import java.util.List;
//
//@Service
//public class CategoryService {
//
//    private final CategoryRepository categoryRepository;
//
//    public CategoryService(CategoryRepository categoryRepository) {
//        this.categoryRepository = categoryRepository;
//    }
//
//    // 3. The final safeguard: Transaction allows ONLY reading
//    @Transactional(readOnly = true)
//    public List<Category> getAllCategories() {
//        return categoryRepository.findAll();
//    }
//}
