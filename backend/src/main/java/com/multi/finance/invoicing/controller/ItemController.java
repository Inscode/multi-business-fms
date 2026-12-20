package com.multi.finance.invoicing.controller;

import com.multi.finance.invoicing.dto.request.ItemRequest;
import com.multi.finance.invoicing.dto.request.StockAdjustRequest;
import com.multi.finance.invoicing.dto.response.ItemResponse;
import com.multi.finance.invoicing.entity.Brand;
import com.multi.finance.invoicing.entity.Item;
import com.multi.finance.invoicing.entity.StockMovement;
import com.multi.finance.invoicing.enums.CategoryType;
import com.multi.finance.invoicing.enums.StockMovementType;
import com.multi.finance.invoicing.repository.BrandRepository;
import com.multi.finance.invoicing.repository.ItemRepository;
import com.multi.finance.invoicing.repository.StockMovementRepository;
import com.multi.finance.invoicing.service.DiscountEngineService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MAIN_ACCOUNTANT')")
@RequestMapping("/api/invoicing/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemRepository itemRepo;
    private final BrandRepository brandRepo;
    private final StockMovementRepository movementRepo;
    private final com.multi.finance.invoicing.service.StockTakeService stockTakeService;
    private final DiscountEngineService engine = new DiscountEngineService();

    /**
     * Active items only by default — pickers must never offer a retired item.
     * The Items screen passes includeInactive=true so they can be seen and reactivated.
     */
    @GetMapping
    public List<ItemResponse> list(@RequestParam(required = false) CategoryType category,
                                   @RequestParam(required = false, defaultValue = "false") boolean includeInactive) {
        List<Item> items;
        if (category != null) {
            if (category == CategoryType.STATIONERY) {
                items = List.of();
            } else {
                items = includeInactive
                        ? itemRepo.findByCategoryWithBrandIncludingInactive(category)
                        : itemRepo.findByCategoryWithBrand(category);
            }
        } else {
            items = includeInactive
                    ? itemRepo.findAllWithBrandExcludingCategory(CategoryType.STATIONERY)
                    : itemRepo.findActiveWithBrandExcludingCategory(CategoryType.STATIONERY);
        }
        return items.stream().map(this::toResponse).toList();
    }

    @PostMapping
    @Transactional
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ItemResponse> create(@Valid @RequestBody ItemRequest req) {
        rejectStationery(req);
        Brand brand = brandRepo.findById(req.getBrandId())
                .orElseThrow(() -> new EntityNotFoundException("Brand not found"));
        Item item = new Item();
        applyRequest(item, req, brand);
        item.setActive(req.getActive() == null || req.getActive());
        itemRepo.save(item);
        return ResponseEntity.ok(toResponse(item));
    }

    @PutMapping("/{id}")
    @Transactional
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ItemResponse> update(@PathVariable Long id, @Valid @RequestBody ItemRequest req) {
        rejectStationery(req);
        Item item = itemRepo.findById(id).orElseThrow(() -> new EntityNotFoundException("Item not found"));
        Brand brand = brandRepo.findById(req.getBrandId())
                .orElseThrow(() -> new EntityNotFoundException("Brand not found"));
        applyRequest(item, req, brand);
        itemRepo.save(item);
        return ResponseEntity.ok(toResponse(item));
    }

    /** Retire an item, or bring a retired one back. */
    @PatchMapping("/{id}/toggle-active")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    // open-in-view is off, so the response mapper needs the session still open to read
    // the item's brand — without this the toggle saves but the reply fails.
    @Transactional
    public ResponseEntity<ItemResponse> toggleActive(@PathVariable Long id) {
        Item item = itemRepo.findById(id).orElseThrow(() -> new EntityNotFoundException("Item not found"));
        item.setActive(!item.isActive());
        itemRepo.save(item);
        return ResponseEntity.ok(toResponse(item));
    }

    @PostMapping("/stock-adjust")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ItemResponse> adjustStock(@Valid @RequestBody StockAdjustRequest req) {
        itemRepo.adjustStock(req.getItemId(), req.getDelta());
        Item item = itemRepo.findById(req.getItemId())
                .orElseThrow(() -> new EntityNotFoundException("Item not found"));
        StockMovement mv = new StockMovement();
        mv.setItem(item);
        mv.setType(StockMovementType.MANUAL_ADJUSTMENT);
        mv.setQuantity(req.getDelta());
        mv.setNotes(req.getNotes());
        movementRepo.save(mv);
        return ResponseEntity.ok(toResponse(item));
    }

    private void applyRequest(Item item, ItemRequest req, Brand brand) {
        item.setItemCode(req.getItemCode());
        item.setDescription(req.getDescription());
        item.setCategory(req.getCategory());
        item.setBrand(brand);
        item.setMrp(req.getMrp());
        item.setMarginPct(req.getMarginPct());
        item.setWholesalePrice(req.getWholesalePrice());
        item.setCostPrice(req.getCostPrice());
        if (req.getActive() != null) item.setActive(req.getActive());
    }

    private void rejectStationery(ItemRequest req) {
        if (req.getCategory() == CategoryType.STATIONERY) {
            throw new IllegalArgumentException("Stationery items are currently unavailable");
        }
    }

    private ItemResponse toResponse(Item item) {
        ItemResponse r = new ItemResponse();
        r.setId(item.getId());
        r.setItemCode(item.getItemCode());
        r.setDescription(item.getDescription());
        r.setCategory(item.getCategory());
        r.setBrandId(item.getBrand().getId());
        r.setBrandName(item.getBrand().getName());
        r.setMrp(item.getMrp());
        r.setMarginPct(item.getMarginPct());
        if (item.getWholesalePrice() != null) {
            r.setWsp(item.getWholesalePrice());
        } else if (item.getMrp() != null) {
            r.setWsp(engine.computeWsp(item));
        }
        r.setWholesalePrice(item.getWholesalePrice());
        if (isAdmin()) r.setCostPrice(item.getCostPrice());
        r.setActive(item.isActive());
        r.setStockQty(item.getStockQty());
        r.setFreeIssueBuyQty(item.getFreeIssueBuyQty());
        r.setFreeIssueFreeQty(item.getFreeIssueFreeQty());
        return r;
    }

    private boolean isAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }

    /**
     * What a physical count would do, before any of it is written.
     *
     * <p>Always read this first. The counted figure overwrites the system's, so there is
     * no balance left afterwards to reveal a typo — this is the only point at which a 5
     * typed where 50 was meant is still visible.
     */
    @PostMapping("/stock-take/preview")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<com.multi.finance.invoicing.dto.response.StockTakePreview> previewStockTake(
            @Valid @RequestBody com.multi.finance.invoicing.dto.request.StockTakeRequest req) {
        return ResponseEntity.ok(stockTakeService.preview(req));
    }

    /** Writes the count — one adjustment per item, all in one transaction. */
    @PostMapping("/stock-take/apply")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<com.multi.finance.invoicing.dto.response.StockTakePreview> applyStockTake(
            @Valid @RequestBody com.multi.finance.invoicing.dto.request.StockTakeRequest req,
            java.security.Principal principal) {
        return ResponseEntity.ok(
                stockTakeService.apply(req, principal == null ? null : principal.getName()));
    }
}
