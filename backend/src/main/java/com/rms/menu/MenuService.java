package com.rms.menu;

import com.rms.common.exception.RmsException;
import com.rms.menu.dto.MenuItemRequest;
import com.rms.menu.dto.MenuItemResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MenuService {

    private final MenuItemRepository menuItemRepository;
    private final MenuCategoryRepository categoryRepository;
    private final RestaurantBranchRepository branchRepository;

    public List<MenuItemResponse> getItems(UUID branchId, Boolean availableOnly) {
        List<MenuItem> items = Boolean.TRUE.equals(availableOnly)
                ? menuItemRepository.findAvailableByBranchId(branchId)
                : menuItemRepository.findAllByBranchId(branchId);
        return items.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<MenuCategory> getCategories(UUID branchId) {
        return categoryRepository.findAllByBranchId(branchId);
    }

    @Transactional
    public MenuItemResponse createItem(UUID branchId, MenuItemRequest request) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        MenuCategory category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findActiveById(request.getCategoryId())
                    .orElseThrow(() -> RmsException.notFound("Category", request.getCategoryId()));
        }

        MenuItem item = MenuItem.builder()
                .branch(branch)
                .category(category)
                .name(request.getName())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .basePrice(request.getBasePrice())
                .gstRate(request.getGstRate())
                .foodType(request.getFoodType())
                .isAvailable(request.isAvailable())
                .isFeatured(request.isFeatured())
                .prepTimeMin(request.getPrepTimeMin())
                .sortOrder(request.getSortOrder())
                .build();

        return toResponse(menuItemRepository.save(item));
    }

    @Transactional
    public MenuItemResponse updateItem(UUID branchId, UUID itemId, MenuItemRequest request) {
        MenuItem item = menuItemRepository.findActiveById(itemId)
                .filter(i -> i.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Menu item", itemId));

        if (request.getCategoryId() != null) {
            MenuCategory category = categoryRepository.findActiveById(request.getCategoryId())
                    .orElseThrow(() -> RmsException.notFound("Category", request.getCategoryId()));
            item.setCategory(category);
        } else {
            item.setCategory(null);
        }

        item.setName(request.getName());
        item.setDescription(request.getDescription());
        item.setImageUrl(request.getImageUrl());
        item.setBasePrice(request.getBasePrice());
        item.setGstRate(request.getGstRate());
        item.setFoodType(request.getFoodType());
        item.setAvailable(request.isAvailable());
        item.setFeatured(request.isFeatured());
        item.setPrepTimeMin(request.getPrepTimeMin());
        item.setSortOrder(request.getSortOrder());

        return toResponse(menuItemRepository.save(item));
    }

    @Transactional
    public void deleteItem(UUID branchId, UUID itemId) {
        MenuItem item = menuItemRepository.findActiveById(itemId)
                .filter(i -> i.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Menu item", itemId));
        item.softDelete();
        menuItemRepository.save(item);
    }

    @Transactional
    public MenuCategory createCategory(UUID branchId, String name, String description, int sortOrder) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));
        MenuCategory cat = MenuCategory.builder()
                .branch(branch).name(name).description(description).sortOrder(sortOrder).build();
        return categoryRepository.save(cat);
    }

    @Transactional
    public MenuCategory updateCategory(UUID branchId, UUID categoryId, String name, String description, int sortOrder, boolean isActive) {
        MenuCategory cat = categoryRepository.findActiveById(categoryId)
                .filter(c -> c.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Category", categoryId));
        cat.setName(name);
        cat.setDescription(description);
        cat.setSortOrder(sortOrder);
        cat.setActive(isActive);
        return categoryRepository.save(cat);
    }

    @Transactional
    public void deleteCategory(UUID branchId, UUID categoryId) {
        MenuCategory cat = categoryRepository.findActiveById(categoryId)
                .filter(c -> c.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Category", categoryId));
        cat.softDelete();
        categoryRepository.save(cat);
    }

    private MenuItemResponse toResponse(MenuItem item) {
        return MenuItemResponse.builder()
                .id(item.getId())
                .name(item.getName())
                .description(item.getDescription())
                .imageUrl(item.getImageUrl())
                .basePrice(item.getBasePrice())
                .gstRate(item.getGstRate())
                .foodType(item.getFoodType())
                .isAvailable(item.isAvailable())
                .isFeatured(item.isFeatured())
                .prepTimeMin(item.getPrepTimeMin())
                .sortOrder(item.getSortOrder())
                .categoryId(item.getCategory() != null ? item.getCategory().getId() : null)
                .categoryName(item.getCategory() != null ? item.getCategory().getName() : null)
                .branchId(item.getBranch().getId())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }
}
