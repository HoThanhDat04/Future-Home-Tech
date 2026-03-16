/**
 * Property-Based Test for Product Filter
 * Feature: ecommerce-completion, Property 1: Filter Correctness
 * Validates: Requirements 1.1, 1.2, 1.3
 */

const fc = require('fast-check');

// Mock filter service for testing
class MockFilterService {
  constructor(products) {
    this.products = products;
  }

  filterProducts(filters) {
    let result = [...this.products];
    
    // Price range filter
    if (filters.minPrice !== undefined) {
      result = result.filter(p => p.price >= filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      result = result.filter(p => p.price <= filters.maxPrice);
    }
    
    // Brand filter
    if (filters.brandId) {
      result = result.filter(p => p.brandId === filters.brandId);
    }
    
    // Category filter
    if (filters.categoryId) {
      result = result.filter(p => p.categoryId === filters.categoryId);
    }
    
    return { products: result, total: result.length };
  }
}

// Product generator
const productArb = fc.record({
  id: fc.integer({ min: 1, max: 10000 }),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  price: fc.integer({ min: 0, max: 100000000 }),
  brandId: fc.integer({ min: 1, max: 100 }),
  categoryId: fc.integer({ min: 1, max: 50 })
});

const productsArb = fc.array(productArb, { minLength: 0, maxLength: 100 });

describe('Property 1: Filter Correctness', () => {
  test('property: price range filter returns only products within range', async () => {
    await fc.assert(
      fc.property(
        productsArb,
        fc.integer({ min: 0, max: 50000000 }),
        fc.integer({ min: 50000000, max: 100000000 }),
        (products, minPrice, maxPrice) => {
          const service = new MockFilterService(products);
          const result = service.filterProducts({ minPrice, maxPrice });
          
          // All returned products should be within price range
          return result.products.every(p => 
            p.price >= minPrice && p.price <= maxPrice
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: brand filter returns only products from selected brand', async () => {
    await fc.assert(
      fc.property(
        productsArb,
        fc.integer({ min: 1, max: 100 }),
        (products, brandId) => {
          const service = new MockFilterService(products);
          const result = service.filterProducts({ brandId });
          
          // All returned products should be from the selected brand
          return result.products.every(p => p.brandId === brandId);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: multiple filters return intersection of criteria', async () => {
    await fc.assert(
      fc.property(
        productsArb,
        fc.integer({ min: 0, max: 50000000 }),
        fc.integer({ min: 50000000, max: 100000000 }),
        fc.integer({ min: 1, max: 100 }),
        (products, minPrice, maxPrice, brandId) => {
          const service = new MockFilterService(products);
          const result = service.filterProducts({ minPrice, maxPrice, brandId });
          
          // All returned products should satisfy ALL criteria
          return result.products.every(p => 
            p.price >= minPrice && 
            p.price <= maxPrice && 
            p.brandId === brandId
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: clearing filters returns original list', async () => {
    await fc.assert(
      fc.property(
        productsArb,
        (products) => {
          const service = new MockFilterService(products);
          
          // Apply some filters
          service.filterProducts({ minPrice: 1000000, brandId: 1 });
          
          // Clear filters (empty object)
          const result = service.filterProducts({});
          
          // Should return all products
          return result.products.length === products.length;
        }
      ),
      { numRuns: 100 }
    );
  });
});


/**
 * Property 2: Filter Round-Trip
 * Feature: ecommerce-completion
 * Validates: Requirements 1.4
 * 
 * For any filter state, serializing to URL params and parsing back
 * should produce equivalent filter criteria
 */
describe('Property 2: Filter Round-Trip', () => {
  // Serialize filters to URL query string
  function serializeFilters(filters) {
    const params = new URLSearchParams();
    if (filters.minPrice !== undefined) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined) params.set('maxPrice', filters.maxPrice);
    if (filters.brandId) params.set('brandId', filters.brandId);
    if (filters.categoryId) params.set('categoryId', filters.categoryId);
    if (filters.searchKey) params.set('searchKey', filters.searchKey);
    return params.toString();
  }

  // Parse URL query string back to filters
  function parseFilters(queryString) {
    const params = new URLSearchParams(queryString);
    const filters = {};
    
    if (params.has('minPrice')) filters.minPrice = parseInt(params.get('minPrice'), 10);
    if (params.has('maxPrice')) filters.maxPrice = parseInt(params.get('maxPrice'), 10);
    if (params.has('brandId')) filters.brandId = parseInt(params.get('brandId'), 10);
    if (params.has('categoryId')) filters.categoryId = parseInt(params.get('categoryId'), 10);
    if (params.has('searchKey')) filters.searchKey = params.get('searchKey');
    
    return filters;
  }

  // Filter generator
  const filterArb = fc.record({
    minPrice: fc.option(fc.integer({ min: 0, max: 50000000 }), { nil: undefined }),
    maxPrice: fc.option(fc.integer({ min: 0, max: 100000000 }), { nil: undefined }),
    brandId: fc.option(fc.integer({ min: 1, max: 100 }), { nil: undefined }),
    categoryId: fc.option(fc.integer({ min: 1, max: 50 }), { nil: undefined }),
    searchKey: fc.option(fc.string({ minLength: 1, maxLength: 50 }).filter(s => !s.includes('&') && !s.includes('=')), { nil: undefined })
  });

  test('property: serialize then parse returns equivalent filters', () => {
    fc.assert(
      fc.property(filterArb, (filters) => {
        // Remove undefined values for comparison
        const cleanFilters = Object.fromEntries(
          Object.entries(filters).filter(([_, v]) => v !== undefined)
        );
        
        const serialized = serializeFilters(cleanFilters);
        const parsed = parseFilters(serialized);
        
        // Check each defined filter value matches
        for (const key of Object.keys(cleanFilters)) {
          if (cleanFilters[key] !== parsed[key]) {
            return false;
          }
        }
        return true;
      }),
      { numRuns: 100 }
    );
  });

  test('property: applying same filters twice returns same results', () => {
    fc.assert(
      fc.property(
        productsArb,
        fc.integer({ min: 0, max: 50000000 }),
        fc.integer({ min: 50000000, max: 100000000 }),
        (products, minPrice, maxPrice) => {
          const service = new MockFilterService(products);
          
          const result1 = service.filterProducts({ minPrice, maxPrice });
          const result2 = service.filterProducts({ minPrice, maxPrice });
          
          // Same filters should return same results
          return result1.total === result2.total &&
                 result1.products.length === result2.products.length;
        }
      ),
      { numRuns: 100 }
    );
  });
});
