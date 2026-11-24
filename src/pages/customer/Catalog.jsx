import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api/axios";
import {
  getPublicProductTypeFilters,
  getPublicProducts,
} from "../../api/product";
import "../../styles/product.css";

const DEFAULT_SORT = "-createdAt";

export default function Catalog() {
  const [searchParams] = useSearchParams();

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const productType = searchParams.get("productType") || "";

  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [filterValues, setFilterValues] = useState({});
  const [appliedFilters, setAppliedFilters] = useState({});
  const [priceRange, setPriceRange] = useState({ minPrice: "", maxPrice: "" });
  const [appliedPriceRange, setAppliedPriceRange] = useState({
    minPrice: "",
    maxPrice: "",
  });

  const [filterOpen, setFilterOpen] = useState(false);

  // Open popup when category or product type is chosen from navbar
  useEffect(() => {
    setPage(1);
    setBrand("");
    setFilterValues({});
    setAppliedFilters({});
    setPriceRange({ minPrice: "", maxPrice: "" });
    setAppliedPriceRange({ minPrice: "", maxPrice: "" });

    if (category || productType) {
      setFilterOpen(true);
    } else {
      setFilterOpen(false);
    }
  }, [search, category, productType]);

  const brandsQuery = useQuery({
    queryKey: ["public-brands", productType],
    queryFn: () =>
      api
        .get("/brand/public", {
          params: productType ? { productType } : {},
        })
        .then((r) => r.data.data || []),
  });

  const filtersQuery = useQuery({
    queryKey: ["public-product-type-filters", productType],
    queryFn: () => getPublicProductTypeFilters(productType),
    enabled: Boolean(productType),
  });

  const selectedAttributes = Object.fromEntries(
    Object.entries(appliedFilters).filter(([, value]) => value)
  );

  const params = { page, limit: 12, sort };
  if (search.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (productType) params.productType = productType;
  if (brand) params.brand = brand;
  if (Object.keys(selectedAttributes).length) {
    params.attributes = JSON.stringify(selectedAttributes);
  }
  if (appliedPriceRange.minPrice) params.minPrice = appliedPriceRange.minPrice;
  if (appliedPriceRange.maxPrice) params.maxPrice = appliedPriceRange.maxPrice;

  const productsQuery = useQuery({
    queryKey: ["catalog-products", params],
    queryFn: () => getPublicProducts(params),
  });

  const brands = brandsQuery.data || [];
  const availableFilters = filtersQuery.data?.data?.attributes || [];
  const products = productsQuery.data?.data || [];
  const pagination = productsQuery.data?.pagination;
  const resultCount = pagination?.total ?? products.length;

  const applyFilters = () => {
    setAppliedFilters(
      Object.fromEntries(
        Object.entries(filterValues).filter(([, value]) => value)
      )
    );
    setAppliedPriceRange(priceRange);
    setPage(1);
    setFilterOpen(false);
  };

  const clearExtraFilters = () => {
    setBrand("");
    setSort(DEFAULT_SORT);
    setPage(1);
    setFilterValues({});
    setAppliedFilters({});
    setPriceRange({ minPrice: "", maxPrice: "" });
    setAppliedPriceRange({ minPrice: "", maxPrice: "" });
  };

  const formatPrice = (item) => {
    if (item.minPrice == null) return "—";
    if (item.minPrice === item.maxPrice) return `$${item.minPrice}`;
    return `$${item.minPrice} – $${item.maxPrice}`;
  };

  const hasNavFilter = Boolean(category || productType);

  return (
    <div className="prod-page catalog-page">
      {filterOpen && (
        <div
          className="filter-modal-backdrop"
          onClick={() => setFilterOpen(false)}
        >
          <div
            className="filter-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
          >
            <div className="filter-modal-header">
              <h2>Refine results</h2>
              <button
                type="button"
                className="filter-modal-close"
                onClick={() => setFilterOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="filter-modal-body">
              <label>
                <span>Brand</span>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                >
                  <option value="">All brands</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Sort</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="-createdAt">Newest</option>
                  <option value="createdAt">Oldest</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="-name">Name (Z–A)</option>
                  <option value="minPrice">Price ↑</option>
                  <option value="-minPrice">Price ↓</option>
                </select>
              </label>

              <label>
                <span>Min price</span>
                <input
                  type="number"
                  min="0"
                  value={priceRange.minPrice}
                  onChange={(e) =>
                    setPriceRange((p) => ({ ...p, minPrice: e.target.value }))
                  }
                  placeholder="0"
                />
              </label>

              <label>
                <span>Max price</span>
                <input
                  type="number"
                  min="0"
                  value={priceRange.maxPrice}
                  onChange={(e) =>
                    setPriceRange((p) => ({ ...p, maxPrice: e.target.value }))
                  }
                  placeholder="Any"
                />
              </label>

              {productType && availableFilters.length > 0 && (
                <div className="filter-modal-attrs">
                  {availableFilters.map(({ attribute, values }) => (
                    <label key={attribute._id}>
                      <span>{attribute.name}</span>
                      <select
                        value={filterValues[attribute._id] || ""}
                        onChange={(e) =>
                          setFilterValues((c) => ({
                            ...c,
                            [attribute._id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">All</option>
                        {values.map((val) => (
                          <option key={val} value={val}>
                            {val}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="filter-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={clearExtraFilters}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={applyFilters}
              >
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="catalog-results-bar">
        <p>
          {productsQuery.isLoading
            ? "Looking for products…"
            : `${resultCount} product${resultCount === 1 ? "" : "s"}`}
        </p>
      </div>

      {productsQuery.isLoading ? (
        <div className="catalog-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="catalog-card catalog-skeleton" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="prod-empty catalog-empty">
          <h3>Nothing here yet</h3>
          <p className="prod-meta">Try another category or clear filters.</p>
        </div>
      ) : (
        <div className="catalog-grid">
          {products.map((item) => (
            <Link
              key={item._id}
              to={`/products/${item._id}`}
              className="catalog-card"
            >
              <div className="catalog-card-media">
                {item.image?.url ? (
                  <img src={item.image.url} alt={item.name} loading="lazy" />
                ) : (
                  <div className="catalog-card-placeholder">No image</div>
                )}
                {item.isSoldOut && (
                  <span className="catalog-sold-out">Sold out</span>
                )}
              </div>
              <div className="catalog-card-body">
                {(item.brandName || item.brand?.name) && (
                  <span className="catalog-brand">
                    {item.brandName || item.brand?.name}
                  </span>
                )}
                <h3>{item.name}</h3>
                <p className="catalog-price">{formatPrice(item)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="catalog-pagination">
          <button
            type="button"
            className="btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}